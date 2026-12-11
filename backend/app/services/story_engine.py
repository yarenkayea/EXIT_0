import json
import uuid
from typing import Dict, Any, List, Optional, Tuple
from sqlalchemy.orm import Session
from ..models import (
    GameSession,
    Scene,
    Choice,
    Character,
    CharacterState,
    Item,
    SessionItem,
    Evidence,
    SessionEvidence,
    SessionFlag,
    DecisionLog,
)
from ..config import INITIAL_PLAYER_STATE, INITIAL_BAYES_PRIORS
from .condition_engine import ConditionEvaluator
from .effect_engine import EffectEngine
from .decision_engine import DecisionEngine
from .bayes import update_bayes_posterior
from .regret import calculate_regret


class StoryEngine:
    """
    Manages session lifecycle, choice evaluation, state transitions, and decision logging.
    """

    @classmethod
    def create_session(
        cls,
        db: Session,
        player_name: str = "Subject 07",
        risk_attitude_alpha: float = 0.5,
    ) -> GameSession:
        """Initializes a new game session with 7 characters, initial stats, and priors."""
        session_id = str(uuid.uuid4())
        first_scene = db.query(Scene).filter(Scene.id == "orientation_00").first()
        initial_scene_id = first_scene.id if first_scene else "orientation_00"

        session = GameSession(
            id=session_id,
            player_name=player_name,
            current_scene_id=initial_scene_id,
            health=INITIAL_PLAYER_STATE["health"],
            stress=INITIAL_PLAYER_STATE["stress"],
            energy=INITIAL_PLAYER_STATE["energy"],
            resources=INITIAL_PLAYER_STATE["resources"],
            information=INITIAL_PLAYER_STATE["information"],
            group_cohesion=INITIAL_PLAYER_STATE["group_cohesion"],
            zone_stability=INITIAL_PLAYER_STATE["zone_stability"],
            time_remaining_minutes=INITIAL_PLAYER_STATE["time_remaining_minutes"],
            risk_attitude_alpha=risk_attitude_alpha,
            status="ACTIVE",
            bayes_posterior_json=json.dumps(INITIAL_BAYES_PRIORS),
        )
        db.add(session)
        db.flush()

        # Initialize the 6 companions
        characters = db.query(Character).all()
        for char in characters:
            c_state = CharacterState(
                session_id=session_id,
                character_id=char.id,
                alive=True,
                health=100.0,
                stress=10.0,
                trust=50.0,
                injured=False,
                separated=False,
                residual_risk=0.0,
            )
            db.add(c_state)

        db.commit()
        db.refresh(session)
        return session

    @classmethod
    def get_session_context(cls, db: Session, session: GameSession) -> Dict[str, Any]:
        """Builds state dictionary for condition evaluation and effect application."""
        items = [si.item.code for si in session.items if si.item]
        evidence = [se.evidence.code for se in session.evidence if se.evidence]
        flags = {sf.key: sf.value for sf in session.flags}
        characters = {}
        for cs in session.character_states:
            if cs.character:
                characters[cs.character.code] = {
                    "alive": cs.alive,
                    "health": cs.health,
                    "stress": cs.stress,
                    "trust": cs.trust,
                    "injured": cs.injured,
                    "separated": cs.separated,
                    "residual_risk": cs.residual_risk,
                }

        stats = {
            "health": session.health,
            "stress": session.stress,
            "energy": session.energy,
            "resources": session.resources,
            "information": session.information,
            "group_cohesion": session.group_cohesion,
            "zone_stability": session.zone_stability,
            "time_remaining_minutes": session.time_remaining_minutes,
        }

        return {
            "stats": stats,
            "items": items,
            "evidence": evidence,
            "flags": flags,
            "characters": characters,
        }

    @classmethod
    def evaluate_choices_for_scene(
        cls,
        db: Session,
        scene: Scene,
        session: GameSession,
    ) -> List[Dict[str, Any]]:
        """Returns list of choices annotated with availability and lock reason."""
        ctx = cls.get_session_context(db, session)
        choices_data = []

        for ch in scene.choices:
            is_avail, lock_reason = ConditionEvaluator.evaluate(ch.conditions_json, ctx)
            if ch.hidden_until_available and not is_avail:
                continue  # skip secret locked choices

            payoffs = None
            if ch.payoff_matrix_json:
                try:
                    payoffs = json.loads(ch.payoff_matrix_json)
                except Exception:
                    payoffs = None

            probs = None
            if ch.state_probabilities_json:
                try:
                    probs = json.loads(ch.state_probabilities_json)
                except Exception:
                    probs = None

            crit_dict = None
            if ch.criteria:
                crit_dict = {
                    "safety": ch.criteria.safety,
                    "information_gain": ch.criteria.information_gain,
                    "resource_preservation": ch.criteria.resource_preservation,
                    "group_cohesion": ch.criteria.group_cohesion,
                    "time_efficiency": ch.criteria.time_efficiency,
                    "threat_exposure": ch.criteria.threat_exposure,
                }

            choices_data.append({
                "choice_obj": ch,
                "id": ch.id,
                "scene_id": ch.scene_id,
                "label": ch.label,
                "description": ch.description,
                "next_scene_id": ch.next_scene_id,
                "order_index": ch.order_index,
                "criteria": crit_dict,
                "is_available": is_avail,
                "lock_reason": lock_reason,
                "payoff_matrix": payoffs,
                "state_probabilities": probs,
                "outcome_text": ch.outcome_text,
            })

        return choices_data

    @classmethod
    def process_decision(
        cls,
        db: Session,
        session: GameSession,
        choice_id: str,
        *,
        commit: bool = True,
    ) -> Dict[str, Any]:
        """
        Executes player decision:
        - Validates choice
        - Computes DSS recommendation at current instant
        - Records state before
        - Applies effects (clamping, items, evidence, flags, characters)
        - Updates Bayesian posterior if new evidence added
        - Determines next scene
        - Persists DecisionLog
        - Updates session in database
        """
        current_scene = db.query(Scene).filter(Scene.id == session.current_scene_id).first()
        if not current_scene:
            raise ValueError(f"Current scene '{session.current_scene_id}' not found.")

        # Find requested choice
        choice = db.query(Choice).filter(Choice.id == choice_id, Choice.scene_id == current_scene.id).first()
        if not choice:
            raise ValueError(f"Choice '{choice_id}' does not belong to scene '{current_scene.id}'.")

        ctx_before = cls.get_session_context(db, session)
        is_avail, lock_reason = ConditionEvaluator.evaluate(choice.conditions_json, ctx_before)
        if not is_avail:
            raise ValueError(f"Choice is locked: {lock_reason}")

        # Compute DSS analysis for available choices at this moment
        # Only pass truly available (unlocked) choices to DSS — no fallback to locked ones
        choices_eval = cls.evaluate_choices_for_scene(db, current_scene, session)
        available_choices = [c["choice_obj"] for c in choices_eval if c["is_available"]]
        dss_analysis = DecisionEngine.evaluate_scene_decision(current_scene, available_choices, session)

        rec_choice_id = dss_analysis.get("recommended_choice_id")
        followed_rec = (choice_id == rec_choice_id)

        # Selected and recommended scores
        ranking = dss_analysis.get("ranking", [])
        selected_score = None
        recommended_score = None
        for r in ranking:
            if r.get("choice_id") == choice_id:
                selected_score = r.get("score")
            if r.get("choice_id") == rec_choice_id:
                recommended_score = r.get("score")

        if recommended_score is None and ranking:
            recommended_score = ranking[0].get("score")
        if selected_score is None and ranking:
            selected_score = next((r.get("score") for r in ranking if r.get("choice_id") == choice_id), None)

        regret_val = calculate_regret(selected_score, recommended_score)

        # Snapshot state before
        state_before = {
            "bayes_posterior": json.loads(session.bayes_posterior_json) if session.bayes_posterior_json else INITIAL_BAYES_PRIORS,
            "health": session.health,
            "stress": session.stress,
            "energy": session.energy,
            "resources": session.resources,
            "information": session.information,
            "group_cohesion": session.group_cohesion,
            "zone_stability": session.zone_stability,
            "time_remaining_minutes": session.time_remaining_minutes,
            "status": session.status,
            "items": list(ctx_before["items"]),
            "evidence": list(ctx_before["evidence"]),
            "flags": dict(ctx_before["flags"]),
            "characters": dict(ctx_before["characters"]),
        }

        # Apply choice effects
        raw_effects = choice.effects_json
        effects_dict = json.loads(raw_effects) if isinstance(raw_effects, str) else (raw_effects or {})
        updated_state = EffectEngine.apply_effects(effects_dict, state_before)

        # Update Session model stats
        session.health = updated_state["health"]
        session.stress = updated_state["stress"]
        session.energy = updated_state["energy"]
        session.resources = updated_state["resources"]
        session.information = updated_state["information"]
        session.group_cohesion = updated_state["group_cohesion"]
        session.zone_stability = updated_state["zone_stability"]
        session.time_remaining_minutes = updated_state["time_remaining_minutes"]
        session.status = updated_state["status"]

        # Sync items
        for item_code in updated_state["items"]:
            if item_code not in ctx_before["items"]:
                it_obj = db.query(Item).filter(Item.code == item_code).first()
                if it_obj:
                    db.add(SessionItem(session_id=session.id, item_id=it_obj.id, quantity=1))

        for it_removed in ctx_before["items"]:
            if it_removed not in updated_state["items"]:
                it_obj = db.query(Item).filter(Item.code == it_removed).first()
                if it_obj:
                    db.query(SessionItem).filter(
                        SessionItem.session_id == session.id, SessionItem.item_id == it_obj.id
                    ).delete()

        # Sync evidence and update Bayesian posterior
        curr_posterior = json.loads(session.bayes_posterior_json) if session.bayes_posterior_json else INITIAL_BAYES_PRIORS
        for ev_code in updated_state["evidence"]:
            if ev_code not in ctx_before["evidence"]:
                ev_obj = db.query(Evidence).filter(Evidence.code == ev_code).first()
                if ev_obj:
                    db.add(SessionEvidence(
                        session_id=session.id, evidence_id=ev_obj.id, discovered_at_scene=current_scene.id
                    ))
                    # Perform Bayesian update
                    if ev_obj.likelihoods_json:
                        try:
                            liks = json.loads(ev_obj.likelihoods_json)
                            curr_posterior = update_bayes_posterior(curr_posterior, liks)
                        except Exception:
                            pass

        session.bayes_posterior_json = json.dumps(curr_posterior)

        # Sync flags
        for fk, fv in updated_state["flags"].items():
            flag_obj = db.query(SessionFlag).filter(SessionFlag.session_id == session.id, SessionFlag.key == fk).first()
            if flag_obj:
                flag_obj.value = str(fv)
            else:
                db.add(SessionFlag(session_id=session.id, key=fk, value=str(fv)))

        # Sync characters
        for char_code, cdata in updated_state["characters"].items():
            char_obj = db.query(Character).filter(Character.code == char_code).first()
            if char_obj:
                c_state_obj = db.query(CharacterState).filter(
                    CharacterState.session_id == session.id, CharacterState.character_id == char_obj.id
                ).first()
                if c_state_obj:
                    c_state_obj.alive = cdata.get("alive", True)
                    c_state_obj.health = cdata.get("health", 100.0)
                    c_state_obj.stress = cdata.get("stress", 10.0)
                    c_state_obj.trust = cdata.get("trust", 50.0)
                    c_state_obj.injured = cdata.get("injured", False)
                    c_state_obj.separated = cdata.get("separated", False)
                    c_state_obj.residual_risk = cdata.get("residual_risk", 0.0)

        # Determine next scene
        next_scene_id = choice.next_scene_id or current_scene.id
        if session.status == "GAME_OVER":
            next_scene_id = "game_over_00"

        next_scene = db.query(Scene).filter(Scene.id == next_scene_id).first()
        if next_scene and next_scene.is_ending:
            # GAME_OVER status must NOT be overwritten — game_over_00 is an ending
            # but the session failed; only set COMPLETED for real story endings
            if session.status != "GAME_OVER":
                session.status = "COMPLETED"
            session.ending_id = next_scene.id

        session.current_scene_id = next_scene_id

        # Snapshot state after
        state_after = {
            "health": session.health,
            "stress": session.stress,
            "energy": session.energy,
            "resources": session.resources,
            "information": session.information,
            "group_cohesion": session.group_cohesion,
            "zone_stability": session.zone_stability,
            "time_remaining_minutes": session.time_remaining_minutes,
            "status": session.status,
            "ending_id": session.ending_id,
            "items": list(updated_state["items"]),
            "evidence": list(updated_state["evidence"]),
            "flags": dict(updated_state["flags"]),
            "characters": dict(updated_state["characters"]),
        }

        # Write DecisionLog
        decision_log = DecisionLog(
            session_id=session.id,
            scene_id=current_scene.id,
            selected_choice_id=choice.id,
            recommended_choice_id=rec_choice_id,
            method_used=current_scene.decision_method,
            selected_score=selected_score,
            recommended_score=recommended_score,
            regret=regret_val,
            ranking_json=json.dumps(ranking),
            explanation_json=json.dumps(dss_analysis.get("explanation")),
            state_before_json=json.dumps(state_before),
            state_after_json=json.dumps(state_after),
            followed_recommendation=followed_rec,
        )
        db.add(decision_log)

        if commit:
            db.commit()
        else:
            db.flush()
        db.refresh(session)

        return {
            "success": True,
            "choice_outcome": choice.outcome_text,
            "followed_recommendation": followed_rec,
            "regret": regret_val,
            "next_scene": next_scene,
        }

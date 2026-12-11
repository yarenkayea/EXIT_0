import json
from uuid import uuid4

from sqlalchemy.orm import Session

from ..config import INITIAL_BAYES_PRIORS
from ..models import (
    Character, CharacterState, Choice, DecisionLog, Evidence, GameSession,
    Item, SessionEvidence, SessionFlag, SessionItem,
)
from .bayes import update_bayes_posterior
from .condition_engine import ConditionEvaluator
from .decision_engine import DecisionEngine
from .story_engine import StoryEngine

MAX_DECISIONS = 100


def available_alternatives(log: DecisionLog, choices: list[Choice]) -> list[Choice]:
    state = json.loads(log.state_before_json)
    context = dict(state, stats=state)
    return [
        choice for choice in choices
        if choice.id != log.selected_choice_id
        and ConditionEvaluator.evaluate(choice.conditions_json, context)[0]
    ]


def restore_branch(db: Session, original: GameSession, log: DecisionLog) -> GameSession:
    state = json.loads(log.state_before_json)
    evidence_by_code = {entry.code: entry for entry in db.query(Evidence).all()}
    posterior = state.get("bayes_posterior")
    if posterior is None:
        # Older saves record the evidence in discovery order.
        posterior = INITIAL_BAYES_PRIORS
        for code in state["evidence"]:
            entry = evidence_by_code.get(code)
            if entry and entry.likelihoods_json:
                posterior = update_bayes_posterior(posterior, json.loads(entry.likelihoods_json))

    branch = GameSession(
        id=str(uuid4()),
        player_name=original.player_name,
        current_scene_id=log.scene_id,
        status=state["status"],
        risk_attitude_alpha=original.risk_attitude_alpha,
        bayes_posterior_json=json.dumps(posterior),
        **{key: state[key] for key in (
            "health", "stress", "energy", "resources", "information",
            "group_cohesion", "zone_stability", "time_remaining_minutes",
        )},
    )
    branch.items = [
        SessionItem(item=item, quantity=1)
        for item in db.query(Item).filter(Item.code.in_(state["items"]))
    ]
    branch.evidence = [
        SessionEvidence(evidence=evidence_by_code[code])
        for code in state["evidence"] if code in evidence_by_code
    ]
    branch.flags = [SessionFlag(key=key, value=value) for key, value in state["flags"].items()]
    branch.character_states = [
        CharacterState(character=person, **state["characters"][person.code])
        for person in db.query(Character).all() if person.code in state["characters"]
    ]
    db.add(branch)
    db.flush()
    return branch


def play_branch(db: Session, branch: GameSession, first_choice: Choice) -> list[dict]:
    choice = first_choice
    steps = []
    for _ in range(MAX_DECISIONS):
        steps.append(route_frame(branch, choice.label))
        result = StoryEngine.process_decision(db, branch, choice.id, commit=False)
        if branch.status != "ACTIVE":
            steps.append(route_frame(branch, None))
            return steps
        scene = result["next_scene"]
        if scene is None:
            raise ValueError("Alternatif rotanın sonraki sahnesi bulunamadı.")
        available = [
            entry["choice_obj"] for entry in StoryEngine.evaluate_choices_for_scene(db, scene, branch)
            if entry["is_available"]
        ]
        recommendation = DecisionEngine.evaluate_scene_decision(scene, available, branch)
        choice = next((entry for entry in available if entry.id == recommendation["recommended_choice_id"]), None)
        if choice is None:
            raise ValueError("EDEN bu sahnede uygulanabilir bir seçenek bulamadı.")
    raise ValueError("Alternatif rota 100 adım içinde finale ulaşamadı.")


def route_frame(branch: GameSession, choice_label: str | None) -> dict:
    scene = branch.current_scene
    return {
        "scene": scene.title,
        "background_key": scene.background_key,
        "choice": choice_label,
        "time_remaining_minutes": branch.time_remaining_minutes,
        "health": branch.health,
        "group_cohesion": branch.group_cohesion,
        "living_companions": sum(person.alive for person in branch.character_states),
        "total_companions": len(branch.character_states),
        "characters": [
            {
                "code": person.character.code,
                "name": person.character.name,
                "alive": person.alive,
                "injured": person.injured,
                "separated": person.separated,
                "stress": person.stress,
            }
            for person in branch.character_states if person.character
        ],
    }

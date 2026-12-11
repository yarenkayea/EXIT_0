import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Choice, GameSession, DecisionLog, Scene
from ..schemas import (
    SessionCreateRequest,
    SessionStateResponse,
    CharacterStateSchema,
    ItemSchema,
    EvidenceSchema,
    DecisionLogSchema,
    FinalReportResponse,
    WhatIfRequest,
)
from ..services.route_simulation import available_alternatives, play_branch, restore_branch
from ..services.story_engine import StoryEngine
from ..services.regret import analyze_session_regret
from ..config import INITIAL_BAYES_PRIORS

router = APIRouter(prefix="/api/sessions", tags=["Sessions"])


def calculate_final_outcome(session: GameSession, logs: list[DecisionLog]) -> dict:
    """Summarize story-supported ending facts without changing persisted game state.

    Important: CharacterState.alive describes simulation character status.
    It does NOT prove physical evacuation. The final scenes currently do not
    persist per-character evacuation outcomes, so we never invent identities.
    """
    companions = sorted(session.character_states, key=lambda cs: cs.character_id)
    total = len(companions) + 1  # Player + companions (normally 7).
    ending = session.ending_id

    character_results = [
        {
            "code": cs.character.code if cs.character else cs.character_id,
            "name": cs.character.name if cs.character else cs.character_id,
            "alive": bool(cs.alive),
            "injured": bool(cs.injured),
            "separated": bool(cs.separated),
            "physically_evacuated": None,
            "consciousness_preserved": None,
        }
        for cs in companions
    ]

    outcome = {
        "ending_id": ending,
        "total_participants": total,
        "total_companions": len(companions),
        "living_companions": sum(1 for cs in companions if cs.alive),
        "injured_companions": sum(1 for cs in companions if cs.alive and cs.injured),
        "separated_companions": sum(1 for cs in companions if cs.separated),
        "physical_evacuated_count": None,
        "physical_evacuated_min": 0,
        "physical_evacuated_max": total,
        "not_evacuated_count": None,
        "simulation_retained_count": None,
        "consciousness_preserved_count": None,
        "irreversibly_lost_count": None,
        "official_records_missing_count": None,
        "physical_outcome_unknown_count": total,
        "identity_integrity": "unknown",
        "characters": character_results,
        "player": {"name": session.player_name, "physically_evacuated": None},
        "decision_consequences": [],
        "notes": [],
        "source": "Oyun durumları ve scenes.json final anlatıları; fiziksel tahliye kimlikleri DB'de saklanmıyor.",
    }

    choice_notes = {
        "ramp_reunite": "Selin hastane rampasını açtırdı ve Aras yaralı olarak ekibe geri döndü.",
        "med_use_kit": "Aras ilk yardım çantasıyla tedavi edildi.",
        "med_improvise": "Aras doğaçlama tedavi gördü; yaralanma durumu önemlidir.",
        "med_leave_behind": "Aras gruptan ayrıldı; bu, öldüğü anlamına gelmez.",
        "cross_group_rescue": "Deniz'i kurtarmak için grup müdahale etti.",
        "cross_quick_reach": "Deniz’i tek başına yukarı çektin. Omzun yaralandı.",
    }
    outcome["decision_consequences"] = [
        choice_notes[log.selected_choice_id]
        for log in logs
        if log.selected_choice_id in choice_notes
    ]

    def set_exact_evacuated(count: int) -> None:
        outcome["physical_evacuated_count"] = count
        outcome["physical_evacuated_min"] = count
        outcome["physical_evacuated_max"] = count
        outcome["not_evacuated_count"] = total - count
        outcome["physical_outcome_unknown_count"] = 0

    if ending in {"ending_relay", "ending_handoff"}:
        rescued = 1  # The player wakes in the receiving ward.
        outcome["player"]["physically_evacuated"] = True
        for person in character_results:
            person["physically_evacuated"] = person["alive"]
            person["consciousness_preserved"] = person["alive"]
            rescued += int(person["alive"])
        set_exact_evacuated(rescued)
        outcome["irreversibly_lost_count"] = total - rescued
        outcome["consciousness_preserved_count"] = rescued
        outcome["simulation_retained_count"] = 0
        if ending == "ending_relay":
            outcome["notes"].append("Sevk tutanağı Lara ve Kerem’in yaşamını yitirdiğini doğruluyor.")
        else:
            outcome["notes"].append("Dış laboratuvar yedi yatağı tek tek teslim aldı. Yedi katılımcı da uyandı.")
    elif ending == "ending_priority":
        if total == 7:
            set_exact_evacuated(4)
        outcome["player"]["physically_evacuated"] = True
        outcome["notes"].append(
            "Anlatı yedi kişiden dördünün kurtarıldığını söylüyor; "
            "diğer üç kişi otomatik olarak ölü kabul edilmez. "
            "Kurtarılan dört kişinin kimlikleri veri modelinde belirtilmemiştir."
        )
    elif ending == "ending_safe_forever":
        set_exact_evacuated(0)
        outcome["simulation_retained_count"] = total
        outcome["consciousness_preserved_count"] = total
        outcome["irreversibly_lost_count"] = 0
        for person in character_results:
            person["physically_evacuated"] = False
            person["consciousness_preserved"] = True
        outcome["player"].update({"physically_evacuated": False})
        outcome["notes"].append(
            "Sığınak simülasyonunda kalmak fiziksel tahliye değildir; "
            "anlatıya göre bilinçler silinmiyor."
        )
    elif ending == "ending_merge":
        outcome["identity_integrity"] = "compromised"
        outcome["player"]["physically_evacuated"] = True
        set_exact_evacuated(total)
        for person in character_results:
            person["physically_evacuated"] = True
        outcome["notes"].append(
            "Nöbetçi yedi yataktan da yanıt aldı. Birleştirme sırasında farklı "
            "dallardaki anılar birbirine karıştı."
        )
    elif ending == "ending_purge":
        outcome["physical_evacuated_min"] = 1  # The player wakes in the lab.
        outcome["physical_outcome_unknown_count"] = max(0, total - 1)
        outcome["official_records_missing_count"] = 2 if total == 7 else None
        outcome["identity_integrity"] = "records_erased_or_unverified"
        outcome["player"]["physically_evacuated"] = True
        outcome["notes"].append(
            "Anlatıdaki fotoğrafta beş kişi var ve iki kişinin resmî kaydı yok. "
            "Bu, fiziksel olarak yalnızca beş kişinin kurtulduğuna ya da "
            "iki kişinin kesin öldüğüne kanıt değildir."
        )
    elif ending == "ending_true":
        outcome["physical_evacuated_min"] = 1  # The player wakes in the lab.
        outcome["physical_outcome_unknown_count"] = max(0, total - 1)
        outcome["consciousness_preserved_count"] = total
        outcome["player"]["physically_evacuated"] = True
        for person in character_results:
            person["consciousness_preserved"] = True
        outcome["notes"].append(
            "Protokol Sıfır bilinçleri silmeden karantinaya alır. "
            "Oyuncu fiziksel laboratuvarda uyanır; diğerlerinin fiziksel "
            "tahliyesinin tamamlandığı anlatıda kesinleşmez."
        )
    elif ending == "game_over_00" or session.status == "GAME_OVER":
        outcome["notes"].append(
            "Simülasyon çöktü; bağlantı kesildi. Bu durum bütün katılımcıların "
            "öldüğünü veya fiziksel olarak kurtarıldığını kanıtlamaz."
        )
    else:
        outcome["notes"].append("Oturum bitmedi veya tanınan bir final seçilmedi.")

    if ending not in {"ending_relay", "ending_handoff", "ending_safe_forever", "ending_merge"} and any(cs.separated for cs in companions):
        outcome["notes"].append(
            "Önceki kararlarda gruptan ayrılan karakterler var. "
            "Final anlatısı onların yeniden gruba katıldığını ayrıca doğrulamadığı "
            "için kişi bazında kurtuluş ataması yapılmamıştır."
        )
    if any(not cs.alive for cs in companions) and ending in {
        "ending_safe_forever", "ending_merge", "ending_true"
    }:
        outcome["notes"].append(
            "Dikkat: Önceki karakter durumu ile finalin 'herkes' ifadesi çelişebilir. "
            "Bu tutarsızlık, sahne etkileri düzeyinde ayrıca çözülmelidir."
        )

    return outcome


@router.get("/{session_id}/route-simulation")
def get_route_simulation_options(session_id: str, db: Session = Depends(get_db)):
    session = db.get(GameSession, session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı.")
    if session.status == "ACTIVE":
        raise HTTPException(status_code=409, detail="Alternatif rota için önce oyunu tamamla.")

    options = []
    for step, log in enumerate(session.decision_logs, 1):
        scene = db.get(Scene, log.scene_id)
        selected = db.get(Choice, log.selected_choice_id)
        if scene is None or selected is None:
            continue
        alternatives = available_alternatives(log, scene.choices)
        if alternatives:
            options.append({
                "decision_log_id": log.id,
                "step": step,
                "scene": scene.title,
                "selected": selected.label,
                "alternatives": [{"id": choice.id, "label": choice.label} for choice in alternatives],
            })
    return options


@router.post("/{session_id}/route-simulation")
def run_route_simulation(session_id: str, payload: WhatIfRequest, db: Session = Depends(get_db)):
    session = db.get(GameSession, session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı.")
    if session.status == "ACTIVE":
        raise HTTPException(status_code=409, detail="Alternatif rota için önce oyunu tamamla.")
    logs = session.decision_logs
    log = next((entry for entry in logs if entry.id == payload.decision_log_id), None)
    if log is None:
        raise HTTPException(status_code=404, detail="Karar kaydı bulunamadı.")
    choice = db.get(Choice, payload.alternate_choice_id)
    if choice is None or choice.scene_id != log.scene_id or not available_alternatives(log, [choice]):
        raise HTTPException(status_code=400, detail="Bu alternatif, seçilen karar anında kullanılamıyordu.")

    actual = route_summary(session, logs)
    prefix = [entry for entry in logs if entry.id < log.id]
    transaction = db.begin_nested()
    try:
        branch = restore_branch(db, session, log)
        steps = play_branch(db, branch, choice)
        alternative = route_summary(branch, prefix + branch.decision_logs)
        return {"actual": actual, "alternative": alternative, "steps": steps}
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    finally:
        transaction.rollback()


def route_summary(session: GameSession, logs: list[DecisionLog]) -> dict:
    outcome = calculate_final_outcome(session, logs)
    return {
        "ending_title": session.current_scene.title,
        "time_remaining_minutes": session.time_remaining_minutes,
        "physical_evacuated_count": outcome["physical_evacuated_count"],
        "physical_evacuated_min": outcome["physical_evacuated_min"],
        "total_participants": outcome["total_participants"],
    }


def format_session_state(session: GameSession) -> SessionStateResponse:
    bayes_dict = json.loads(session.bayes_posterior_json) if session.bayes_posterior_json else INITIAL_BAYES_PRIORS

    chars = []
    for cs in session.character_states:
        c_code = cs.character.code if cs.character else "unknown"
        c_name = cs.character.name if cs.character else "Bilinmeyen"
        c_role = cs.character.role if cs.character else ""
        chars.append(CharacterStateSchema(
            character_id=cs.character_id,
            code=c_code,
            name=c_name,
            role=c_role,
            alive=cs.alive,
            health=cs.health,
            stress=cs.stress,
            trust=cs.trust,
            injured=cs.injured,
            separated=cs.separated,
            residual_risk=cs.residual_risk,
        ))

    items = []
    for si in session.items:
        if si.item:
            items.append(ItemSchema(
                code=si.item.code,
                name=si.item.name,
                description=si.item.description,
                quantity=si.quantity,
            ))

    evidences = []
    for se in session.evidence:
        if se.evidence:
            evidences.append(EvidenceSchema(
                code=se.evidence.code,
                title=se.evidence.title,
                description=se.evidence.description,
                discovered_at_scene=se.discovered_at_scene,
            ))

    flags = {f.key: f.value for f in session.flags}

    return SessionStateResponse(
        id=session.id,
        player_name=session.player_name,
        current_scene_id=session.current_scene_id,
        health=session.health,
        stress=session.stress,
        energy=session.energy,
        resources=session.resources,
        information=session.information,
        group_cohesion=session.group_cohesion,
        zone_stability=session.zone_stability,
        time_remaining_minutes=session.time_remaining_minutes,
        risk_attitude_alpha=session.risk_attitude_alpha,
        status=session.status,
        ending_id=session.ending_id,
        bayes_posterior=bayes_dict,
        characters=chars,
        items=items,
        evidence=evidences,
        flags=flags,
    )


@router.post("", response_model=SessionStateResponse)
def create_session(payload: SessionCreateRequest, db: Session = Depends(get_db)):
    session = StoryEngine.create_session(
        db=db,
        player_name=payload.player_name,
        risk_attitude_alpha=payload.risk_attitude_alpha,
    )
    return format_session_state(session)


@router.get("/{session_id}", response_model=SessionStateResponse)
def get_session(session_id: str, db: Session = Depends(get_db)):
    session = db.query(GameSession).filter(GameSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı.")
    return format_session_state(session)


@router.get("/{session_id}/inventory")
def get_inventory(session_id: str, db: Session = Depends(get_db)):
    session = db.query(GameSession).filter(GameSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı.")

    items = []
    for si in session.items:
        if si.item:
            items.append({
                "code": si.item.code,
                "name": si.item.name,
                "description": si.item.description,
                "quantity": si.quantity,
            })
    return {"session_id": session_id, "items": items}


@router.get("/{session_id}/evidence")
def get_evidence(session_id: str, db: Session = Depends(get_db)):
    session = db.query(GameSession).filter(GameSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı.")

    ev_list = []
    for se in session.evidence:
        if se.evidence:
            ev_list.append({
                "code": se.evidence.code,
                "title": se.evidence.title,
                "description": se.evidence.description,
                "discovered_at_scene": se.discovered_at_scene,
            })

    bayes = json.loads(session.bayes_posterior_json) if session.bayes_posterior_json else INITIAL_BAYES_PRIORS
    return {
        "session_id": session_id,
        "evidence": ev_list,
        "threat_hypothesis_posterior": bayes,
    }


@router.get("/{session_id}/history")
def get_history(session_id: str, db: Session = Depends(get_db)):
    session = db.query(GameSession).filter(GameSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı.")

    logs = (
        db.query(DecisionLog, Scene.title)
        .outerjoin(Scene, Scene.id == DecisionLog.scene_id)
        .filter(DecisionLog.session_id == session_id)
        .order_by(DecisionLog.id)
        .all()
    )
    formatted = []
    for l, scene_title in logs:
        formatted.append({
            "id": l.id,
            "session_id": l.session_id,
            "scene_id": l.scene_id,
            "scene_title": scene_title,
            "selected_choice_id": l.selected_choice_id,
            "recommended_choice_id": l.recommended_choice_id,
            "method_used": l.method_used,
            "selected_score": l.selected_score,
            "recommended_score": l.recommended_score,
            "regret": l.regret,
            "followed_recommendation": l.followed_recommendation,
            "ranking": json.loads(l.ranking_json) if l.ranking_json else [],
            "explanation": json.loads(l.explanation_json) if l.explanation_json else {},
            "state_before": json.loads(l.state_before_json) if l.state_before_json else {},
            "state_after": json.loads(l.state_after_json) if l.state_after_json else {},
            "created_at": l.created_at,
        })
    return {"session_id": session_id, "logs": formatted}


@router.get("/{session_id}/final-report", response_model=FinalReportResponse)
def get_final_report(session_id: str, db: Session = Depends(get_db)):
    session = db.query(GameSession).filter(GameSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı.")

    logs = db.query(DecisionLog).filter(DecisionLog.session_id == session_id).order_by(DecisionLog.id).all()

    total_decisions = len(logs)
    followed = sum(1 for l in logs if l.followed_recommendation)
    rejected = total_decisions - followed
    adherence = round((followed / total_decisions * 100.0), 1) if total_decisions > 0 else 0.0

    raw_logs_for_regret = []
    method_counts = {"TOPSIS": 0, "HURWICZ": 0, "EXPECTED_VALUE": 0, "NARRATIVE": 0, "FINAL_TOPSIS": 0}
    timeline = []

    for l in logs:
        m = (l.method_used or "TOPSIS").upper()
        method_counts[m] = method_counts.get(m, 0) + 1
        raw_logs_for_regret.append({
            "id": l.id,
            "scene_id": l.scene_id,
            "selected_score": l.selected_score,
            "recommended_score": l.recommended_score,
            "regret": l.regret,
            "selected_choice_id": l.selected_choice_id,
            "recommended_choice_id": l.recommended_choice_id,
        })
        timeline.append({
            "step": l.id,
            "scene_id": l.scene_id,
            "method": l.method_used,
            "selected_choice": l.selected_choice_id,
            "recommended_choice": l.recommended_choice_id,
            "followed": l.followed_recommendation,
            "regret": l.regret,
        })

    regret_analysis = analyze_session_regret(raw_logs_for_regret)

    surviving_chars = sum(1 for cs in session.character_states if cs.alive)
    separated_chars = sum(1 for cs in session.character_states if cs.separated)
    total_chars = len(session.character_states)

    ending_scene = db.query(Scene).filter(Scene.id == session.ending_id).first() if session.ending_id else None
    ending_title = ending_scene.title if ending_scene else "Bilinmeyen / Devam Eden"
    ending_desc = ending_scene.narrative if ending_scene else "Simülasyon henüz tamamlanmadı."

    bayes = json.loads(session.bayes_posterior_json) if session.bayes_posterior_json else INITIAL_BAYES_PRIORS

    final_stats = {
        "health": session.health,
        "stress": session.stress,
        "energy": session.energy,
        "resources": session.resources,
        "information": session.information,
        "group_cohesion": session.group_cohesion,
        "zone_stability": session.zone_stability,
    }

    disclaimer = (
        "AKADEMİK BİLGİLENDİRME: EDEN Karar Destek Sistemi tarafından üretilen öneriler ve skorlar, "
        "Karar Destek Sistemleri dersi kapsamında çok kriterli karar verme (AHP/TOPSIS), risk (Beklenen Değer) "
        "ve belirsizlik (Hurwicz) algoritmalarını öğretmek üzere hazırlanmış sentetik simülasyon modellerine dayanmaktadır. "
        "Gerçek hayattaki afet veya tahliye süreçleri için bilimsel/tıbbi bir kılavuz niteliği taşımaz."
    )

    return FinalReportResponse(
        session_id=session.id,
        player_name=session.player_name,
        status=session.status,
        ending_id=session.ending_id,
        ending_title=ending_title,
        ending_description=ending_desc,
        total_decisions=total_decisions,
        recommendations_followed=followed,
        recommendations_rejected=rejected,
        dss_adherence_percentage=adherence,
        average_regret=regret_analysis["average_regret"],
        highest_regret_decision=regret_analysis["highest_regret_decision"],
        surviving_characters_count=surviving_chars,
        separated_characters_count=separated_chars,
        total_characters_count=total_chars,
        final_outcome=calculate_final_outcome(session, logs),
        evidence_collected_count=len(session.evidence),
        final_stats=final_stats,
        method_usage_counts=method_counts,
        bayes_final_posterior=bayes,
        decision_timeline=timeline,
        academic_disclaimer=disclaimer,
    )

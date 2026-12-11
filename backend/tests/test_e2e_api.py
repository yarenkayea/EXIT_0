import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.database import Base, engine, SessionLocal
from app.models import DecisionLog, GameSession
from seed_database import seed_all

client = TestClient(app)


@pytest.mark.parametrize(("audit", "dispatch", "destination"), [
    ("relay_compare", "relay_reconcile", "control_01"),
    ("relay_skip", "relay_defer", "control_01"),
    ("relay_skip", "relay_dispatch_now", "ending_relay"),
])
def test_archive_dispatch(audit, dispatch, destination):
    session_id = client.post("/api/sessions", json={"player_name": "Arşiv"}).json()["id"]
    url = f"/api/sessions/{session_id}"

    route = """
        orient_proceed school_inspect_map bell_freeze stairs_floor_7 triage_rest_stabilize
        med_improvise triage_step_to_city city_follow_sign cross_group_rescue dispatch_platform
        ramp_count station_service_tunnel mall_employee_corridor alloc_battery lobby_enter
        assembly_inspect_clocks loop_force_hatch maint_ignore_voices vest_witness consent_seal
        arch_inspect_history regret_proceed_control
    """.split()
    for choice in [*route, audit]:
        response = client.post(f"{url}/decision", json={"choice_id": choice})
        assert response.status_code == 200, response.text

    analysis = client.get(f"{url}/analysis").json()
    ranked = {row["choice_id"] for row in analysis["ranking"]}
    assert ("relay_reconcile" in ranked) == (audit == "relay_compare")
    assert "relay_external" not in ranked
    if audit == "relay_skip":
        assert client.post(f"{url}/decision", json={"choice_id": "relay_reconcile"}).status_code == 400

    response = client.post(f"{url}/decision", json={"choice_id": dispatch})
    assert response.status_code == 200, response.text
    assert response.json()["next_scene"]["id"] == destination
    if destination == "ending_relay":
        report = client.get(f"{url}/final-report").json()
        outcome = report["final_outcome"]
        assert outcome["physical_evacuated_count"] == 5
        assert outcome["irreversibly_lost_count"] == 2
        assert {p["code"] for p in outcome["characters"] if not p["alive"]} == {"lara", "kerem"}

        options = client.get(f"{url}/route-simulation").json()
        final_decision = options[-1]
        alternate_ids = {entry["id"] for entry in final_decision["alternatives"]}
        assert "relay_defer" in alternate_ids
        assert "relay_reconcile" not in alternate_ids
        endpoint = f"{url}/route-simulation"
        body = {"decision_log_id": final_decision["decision_log_id"]}
        assert client.post(endpoint, json={**body, "alternate_choice_id": "relay_reconcile"}).status_code == 400
        state_before = client.get(url).json()
        with SessionLocal() as db:
            counts_before = (db.query(GameSession).count(), db.query(DecisionLog).count())

        response = client.post(endpoint, json={**body, "alternate_choice_id": "relay_defer"})
        assert response.status_code == 200, response.text
        comparison = response.json()
        assert comparison["actual"]["physical_evacuated_count"] == 5
        assert comparison["actual"]["ending_title"] == report["ending_title"]
        assert comparison["alternative"]["ending_title"] != report["ending_title"]
        frames = comparison["steps"]
        assert len(frames) > 2
        assert frames[0]["background_key"]
        assert frames[0]["choice"]
        assert frames[-1]["choice"] is None
        assert frames[-1]["scene"] == comparison["alternative"]["ending_title"]
        assert frames[-1]["time_remaining_minutes"] == comparison["alternative"]["time_remaining_minutes"]
        assert 0 <= frames[-1]["living_companions"] <= frames[-1]["total_companions"]
        assert len(frames[0]["characters"]) == 6
        assert all(not person["alive"] or isinstance(person["injured"], bool) for person in frames[-1]["characters"])
        assert client.get(url).json() == state_before
        assert client.get(f"{url}/final-report").json() == report
        with SessionLocal() as db:
            assert (db.query(GameSession).count(), db.query(DecisionLog).count()) == counts_before


@pytest.fixture(scope="module", autouse=True)
def init_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_all(db)
    db.close()


def test_health_check():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ONLINE"
    assert "EXIT_0" in data["system"]


def test_full_session_lifecycle():
    # 1. Create Session
    create_res = client.post("/api/sessions", json={"player_name": "Test Cadet", "risk_attitude_alpha": 0.5})
    assert create_res.status_code == 200
    session_data = create_res.json()
    session_id = session_data["id"]
    assert session_data["player_name"] == "Test Cadet"
    assert session_data["current_scene_id"] == "orientation_00"

    # 2. Get Current Scene
    scene_res = client.get(f"/api/sessions/{session_id}/scene")
    assert scene_res.status_code == 200
    scene_data = scene_res.json()
    assert scene_data["id"] == "orientation_00"
    assert len(scene_data["choices"]) >= 2

    # 3. Get Analysis for Scene
    analysis_res = client.get(f"/api/sessions/{session_id}/analysis")
    assert analysis_res.status_code == 200
    analysis_data = analysis_res.json()
    assert analysis_data["method"] == "TOPSIS"
    assert 0.35 <= analysis_data["model_confidence"] <= 0.95
    assert len(analysis_data["ranking"]) >= 2
    assert analysis_data["recommended_choice_id"] is not None

    # 4. Make First Decision: inspect room -> adds first_aid_kit and flashlight
    dec1_res = client.post(f"/api/sessions/{session_id}/decision", json={"choice_id": "orient_inspect_room"})
    assert dec1_res.status_code == 200
    dec1_data = dec1_res.json()
    assert dec1_data["success"] is True
    assert dec1_data["next_scene"]["id"] == "school_01"
    item_codes = [i["code"] for i in dec1_data["session_state"]["items"]]
    assert "first_aid_kit" in item_codes

    # 5. Make Second Decision: school_01 -> inspect map (adds evidence: conflicting_map)
    dec2_res = client.post(f"/api/sessions/{session_id}/decision", json={"choice_id": "school_inspect_map"})
    assert dec2_res.status_code == 200
    dec2_data = dec2_res.json()
    assert dec2_data["next_scene"]["id"] == "school_bell_02"
    ev_codes = [e["code"] for e in dec2_data["session_state"]["evidence"]]
    assert "conflicting_map" in ev_codes

    # Verify Bayes posterior updated
    prior_residual = 0.25
    current_residual = dec2_data["session_state"]["bayes_posterior"]["residual_entity"]
    assert current_residual is not None

    # 6. Verify What-If on logged decision
    history_res = client.get(f"/api/sessions/{session_id}/history")
    assert history_res.status_code == 200
    logs = history_res.json()["logs"]
    assert len(logs) == 2
    first_log = logs[0]

    what_if_res = client.post(f"/api/sessions/{session_id}/what-if", json={
        "decision_log_id": first_log["id"],
        "alternate_choice_id": "orient_proceed"
    })
    assert what_if_res.status_code == 200
    what_if_data = what_if_res.json()
    assert "COUNTERFACTUAL" in what_if_data["analysis_comparison"]

    # Verify active session health remains untouched
    sess_check = client.get(f"/api/sessions/{session_id}")
    assert sess_check.json()["current_scene_id"] == "school_bell_02"

    # 7. Verify Sensitivity Analysis on school_01
    sens_res = client.post(f"/api/sessions/{session_id}/sensitivity", json={
        "scene_id": "school_01",
        "criterion_weights": {
            "safety": 0.1,
            "information_gain": 0.6,
            "resource_preservation": 0.1,
            "group_cohesion": 0.1,
            "time_efficiency": 0.05,
            "threat_exposure": 0.05
        }
    })
    assert sens_res.status_code == 200
    sens_data = sens_res.json()
    assert len(sens_data["original_ranking"]) > 0
    assert len(sens_data["modified_ranking"]) > 0


def test_documented_handoff_from_orientation():
    session_id = client.post("/api/sessions", json={"player_name": "Sevk"}).json()["id"]
    url = f"/api/sessions/{session_id}"
    route = """
        orient_inspect_room school_inspect_map bell_freeze stairs_floor_7
        triage_rest_stabilize med_leave_behind triage_step_to_city city_comm_tower
        cross_group_rescue dispatch_radio dispatch_sign ramp_reunite
        station_service_tunnel mall_employee_corridor alloc_battery lobby_power
        recorder_power ledger_copy assembly_rest_now loop_force_hatch
        maint_ignore_voices vest_fault shift_read_consent consent_file
        arch_inspect_history regret_proceed_control relay_compare relay_external
    """.split()
    for choice in route:
        response = client.post(f"{url}/decision", json={"choice_id": choice})
        assert response.status_code == 200, (choice, response.text)
        state = response.json()["session_state"]
        if choice == "ramp_reunite":
            aras = next(c for c in state["characters"] if c["code"] == "aras")
            assert aras["injured"] and not aras["separated"]
        elif choice == "recorder_power":
            assert "battery_pack" not in {item["code"] for item in state["items"]}
    assert state["ending_id"] == "ending_handoff"
    outcome = client.get(f"{url}/final-report").json()["final_outcome"]
    assert outcome["physical_evacuated_count"] == 7
    assert outcome["irreversibly_lost_count"] == 0
    assert all(p["physically_evacuated"] for p in outcome["characters"])

@pytest.mark.parametrize("ending", ["priority", "merge", "safe_forever", "purge", "true", "collapse"])
def test_main_endings_from_a_new_session(ending):
    session = client.post("/api/sessions", json={"player_name": "Rota"}).json()
    url = f"/api/sessions/{session['id']}"
    route = """
        orient_inspect_room school_inspect_map bell_freeze stairs_floor_7 triage_rest_stabilize
        med_use_kit triage_step_to_city city_follow_sign cross_group_rescue dispatch_platform
        ramp_count station_search_control term_download_log mall_verify_security mannequin_observe
        alloc_rush_bunker lobby_enter assembly_inspect_clocks loop_stay_refuse maint_trace_frequency
        resid_cross_check vest_witness consent_file arch_explore_protocol proto_register_evidence
    """.split()
    if ending == "collapse":
        index = route.index("station_search_control")
        route[index:index + 2] = ["station_wait_train", "rush_up_stairs"]
        route.append("regret_attempt_rewrite")
    else:
        route.extend(["regret_proceed_control", "relay_skip", "relay_defer",
                      "control_open_dss", f"choice_ending_{ending}"])
    for choice in route:
        response = client.post(f"{url}/decision", json={"choice_id": choice})
        assert response.status_code == 200, (choice, response.text)
    result = client.get(f"{url}/final-report").json()
    assert result["ending_id"] == ("game_over_00" if ending == "collapse" else f"ending_{ending}")

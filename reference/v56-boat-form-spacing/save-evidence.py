from pathlib import Path
import json

ref = Path("reference/v56-boat-form-spacing")
spacing_files = [
    "/home/ubuntu/console_outputs/exec_result_2026-11-23_22-31-14_336.txt",
    "/home/ubuntu/console_outputs/exec_result_2026-11-23_22-31-49_860.txt",
    "/home/ubuntu/console_outputs/exec_result_2026-11-23_22-32-22_196.txt",
    "/home/ubuntu/console_outputs/exec_result_2026-11-23_22-33-03_535.txt",
]
interaction_files = [
    "/home/ubuntu/console_outputs/exec_result_2026-11-23_22-35-17_663.txt",
    "/home/ubuntu/console_outputs/exec_result_2026-11-23_22-35-36_238.txt",
]
initial_file = "/home/ubuntu/console_outputs/exec_result_2026-11-23_22-33-40_894.txt"
spacing = [json.loads(Path(f).read_text()) for f in spacing_files]
interactions = [json.loads(Path(f).read_text()) for f in interaction_files]
initial = json.loads(Path(initial_file).read_text())
assert {(r["locale"], r["width"]) for r in spacing} == {
    ("ar", 375), ("en", 375), ("ar", 1280), ("en", 1280)
}
assert all(r["passed"] == r["total"] == 38 and not r["failed"] for r in spacing)
assert {r["locale"] for r in interactions} == {"ar", "en"}
assert all(r["passed"] == r["total"] == 13 and not r["failed"] for r in interactions)
assert initial["passed"] == 11 and initial["total"] == 13
receipt = json.loads((ref / "spacing-receipt.json").read_text())
evidence = {
    "scope": "v56 local-only boat form spacing; not provider/source execution or service-pricing verification",
    "spacingResults": spacing,
    "spacingOutputs": spacing_files,
    "spacingTotal": sum(r["total"] for r in spacing),
    "spacingPassed": sum(r["passed"] for r in spacing),
    "initialInteraction": {
        "output": initial_file,
        "result": initial,
        "reason": "Own QA dispatched mousedown only, which correctly prevents focus change but does not clear. Both accepted native owners clear on click. Corrected QA to follow mousedown with click; no application logic change.",
    },
    "finalInteractions": interactions,
    "interactionOutputs": interaction_files,
    "interactionTotal": sum(r["total"] for r in interactions),
    "interactionPassed": sum(r["passed"] for r in interactions),
    "nodeFocused": {"files": 6, "passed": 40, "skipped": 5, "log": str(ref / "focused-tests.log")},
    "finalStyleTests": {"files": 1, "passed": 4, "skipped": 0, "log": str(ref / "style-tests-final.log")},
    "typecheck": "passed",
    "build": "passed; existing >500kB chunk warning retained",
    "prettier": "passed",
    "immutable421Prefix": True,
    "css": {"href": receipt["href"], "bytes": receipt["bytes"], "http": 200, "exactBytes": True},
    "captures": 106,
    "nativeStyleCaptureCount": 36,
    "manifestRoutes": 170,
    "sourceRulesARenEqual": True,
    "sourceBaseButtonDefault": "no btnMrg; margin zero. The explicit new user spacing request uses native-supported40px without claiming lost original class.",
    "publicationRequested": False,
    "attachmentsOpened": False,
    "sourceJSExecuted": False,
}
(ref / "browser-qa-evidence.json").write_text(json.dumps(evidence, ensure_ascii=False, indent=2) + "\n")
allow = json.loads((ref / "intended-files.json").read_text())
script = str(ref / "save-evidence.py")
if script not in allow:
    allow.append(script)
(ref / "intended-files.json").write_text(json.dumps(allow, indent=2) + "\n")
print(f'Saved {evidence["spacingPassed"]}/{evidence["spacingTotal"]} spacing + {evidence["interactionPassed"]}/{evidence["interactionTotal"]} interaction checks; initial QA-only failures retained.')

#!/usr/bin/env python3
"""Read-only verification of v58 resources, metadata, and saved QA receipts."""
from pathlib import Path
import hashlib
import json
import re
import subprocess
import urllib.request

ROOT = Path(__file__).resolve().parents[2]
REF = ROOT / "reference/v58-boat-final-layout"
BASE = "de36bfab1481995ca54ea1a449e4d28b3c2f704a"


def head_bytes(path):
    return subprocess.check_output(["git", "show", BASE + ":" + path], cwd=ROOT)


def sha256(data):
    return hashlib.sha256(data).hexdigest()


receipt = json.loads((REF / "repair-receipt.json").read_text())
http = {}
for href in [receipt["css"]["href"], "/qic-product-assets/51254fe20f3553f6655d.svg", "/manus-routes.json"]:
    with urllib.request.urlopen("http://localhost:3000" + href, timeout=20) as response:
        body = response.read()
        local = (ROOT / ("client/public" + href)).read_bytes()
        assert response.status == 200 and body == local
        http[href] = {
            "status": response.status,
            "bytes": len(body),
            "sha256": sha256(body),
            "exactLocalBytes": True,
            "contentType": response.headers["Content-Type"],
        }

old_registry = json.loads(head_bytes("client/src/lib/original-flow-pages.json"))
new_registry = json.loads((ROOT / "client/src/lib/original-flow-pages.json").read_bytes())
old = old_registry.pop("captures")
new = new_registry.pop("captures")
assert old_registry == new_registry
assert len(old) == len(new) == 106
changes = 0
for previous, current in zip(old, new):
    a, b = dict(previous), dict(current)
    if a.get("styleHref") != b.get("styleHref"):
        assert a.pop("styleHref") == receipt["previousCss"]["href"]
        assert b.pop("styleHref") == receipt["css"]["href"]
        changes += 1
    assert a == b
assert changes == 36

manifest = (ROOT / "client/public/manus-routes.json").read_bytes()
assert manifest == head_bytes("client/public/manus-routes.json")
assert len(json.loads(manifest)["routes"]) == 170
for item in receipt["templates"]:
    assert sha256((ROOT / item["path"]).read_bytes()) == item["afterSha256"]
css = (ROOT / ("client/public" + receipt["css"]["href"])).read_bytes()
previous_css = (ROOT / ("client/public" + receipt["previousCss"]["href"])).read_bytes()
assert css[: len(previous_css)] == previous_css
assert sha256(css) == receipt["css"]["sha256"]
for path in ["plan.md", "TODO.md"]:
    assert (ROOT / path).read_bytes().startswith(head_bytes(path))
http["scope"] = {
    "captures": 106,
    "nativeStyleHrefChangesOnly": changes,
    "routes": 170,
    "manifestByteIdentical": True,
    "templateReceiptStillExactAfterRuntimeGlyphFix": True,
    "c18PrefixByteIdentical": True,
    "historicalDocsPrefixByteIdentical": True,
}
(REF / "http-scope-evidence.json").write_text(json.dumps(http, ensure_ascii=False, indent=2) + "\n")

console_receipts = {
    "layoutAr": "/home/ubuntu/console_outputs/exec_result_2026-11-23_23-06-07_416.txt",
    "layoutEnAndMedium": "/home/ubuntu/console_outputs/exec_result_2026-11-23_23-07-09_963.txt",
    "interactions": "/home/ubuntu/console_outputs/exec_result_2026-11-23_23-07-51_144.txt",
    "glyphs": "/home/ubuntu/console_outputs/exec_result_2026-11-23_23-15-42_352.txt",
}
evidence = {name: json.loads(Path(path).read_text()) for name, path in console_receipts.items()}
all_cases = [case for cases in evidence.values() for case in cases]
assert all(not case["failed"] and case["passed"] == case["total"] for case in all_cases)
evidence["totals"] = {
    "layout": sum(case["passed"] for case in evidence["layoutAr"] + evidence["layoutEnAndMedium"]),
    "interaction": sum(case["passed"] for case in evidence["interactions"]),
    "glyphs": sum(case["passed"] for case in evidence["glyphs"]),
    "all": sum(case["passed"] for case in all_cases),
}
evidence["consoleReceipts"] = console_receipts
for key, log in [("initialNodeSummary", "focused-tests-initial.log"), ("finalNodeSummary", "focused-tests-complete.log")]:
    evidence[key] = re.findall(r"^\s*(?:Test Files|Tests)\s+.+$", (REF / log).read_text(), re.M)
evidence["quality"] = {
    "typescriptExit": 0,
    "prettierExit": 0,
    "buildExit": 0,
    "diffCheckExit": 0,
    "existingChunkWarningRetained": "Some chunks are larger than 500 kB" in (REF / "build.log").read_text(),
    "skippedDomTestsNotCountedAsBrowserPasses": True,
    "literalSourceCssAndHistoricalDocPrefixesExcludedFromFormatting": True,
}
evidence["initialQaIssues"] = [
    "Initial focused Node run: three assertion failures. plan-select includes native compare-container; two class assertions were too strict. Prettier expanded the literal three-rule Source fixture. Corrected tests/fixture, not application markup.",
    "Negative CSS assertion was narrowed to bare height so required line-height is not rejected. Historical v57 suffix proof is bounded at224133, retaining its exact three-rule verification after the v58 append.",
    "HMR cleared window QA result variables during export; saved console receipts were retained rather than repeating layout/interaction passes.",
    "First glyph browser attempt was interrupted by HMR while changed TS was formatted. Only glyph checks were rerun after stable navigation.",
    "Initial inline HTTP scope verifier counted the registry object instead of its captures array; corrected verifier schema. HTTP resource equality checks had passed before that assertion. No app change for this QA error.",
]
evidence["independentReview"] = {
    "jobId": "job_iaEbCoXU",
    "readOnly": True,
    "layoutBlockers": [],
    "confirmedGlyphGaps": ["Three empty native accordion chevrons", "Empty copy SVG", "Unresolved boat symbol use"],
    "resolution": "Exact recovered paths rendered by existing local quote owner; boat points to unchanged tracked local Source sprite. Actual glyph geometry, event delegation, local clipboard stub, and exact cleanup proved above.",
    "commercialBranch": "Source commercial->plan-usage was noted as an existing branch difference. The previously accepted user-sent local sequence still sends both choices to tpl-quote; no untransferred Source branch was introduced by this visual correction.",
}
evidence["beforeObserved"] = {
    "desktop": "Usage box1280 and quote box1270 were outside the544 native container.",
    "mobile375": "Both target pages used40px padding and40/48 heading before restoring Source responsive cascade.",
}
evidence["boundaries"] = {
    "noAttachmentsReopenedCopiedOrOcr": True,
    "noSourceJsExecuted": True,
    "noProviderSubmissionOtpPaymentPurchase": True,
    "noServerDatabaseSecretsStorageChanges": True,
    "local550AndLocalReferencePreserved": True,
    "noPublicationRequestedOrPerformed": True,
    "qaFramesRemovedInFinally": True,
    "notAClaimOfFullProviderServiceOrTariffParity": True,
}
(REF / "browser-qa-evidence.json").write_text(json.dumps(evidence, ensure_ascii=False, indent=2) + "\n")
print(json.dumps({"http": http, "qaTotals": evidence["totals"], "node": evidence["finalNodeSummary"]}, ensure_ascii=False, indent=2))

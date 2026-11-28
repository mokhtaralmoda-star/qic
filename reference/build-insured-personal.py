"""Build observed individual-branch insured-info templates (v93).

Base: the sanitized company-branch template (keeps the page's scoped-style hash
data-v-1dccb1eb). The personal section is taken from the original DOM captured
with Playwright (fake data) in /tmp/v89/ins-o-{ar,en}.html; the page hash of the
newer capture (4df7f4c6) is mapped back to the CSS hash (1dccb1eb).
Values are never copied (all inputs left empty).
"""
import re, sys
from bs4 import BeautifulSoup

qid_label_modal = {"ar": ("تاريخ صلاحية البطاقة القطرية", "مكتوب على الجانب الأمامي من البطاقة الشخصية"), "en": ("QID expiry date", "It is printed on the front of your Residency Permit")}
BASE = "/home/ubuntu/qichome/client/src/lib/original-flows/car/"
for loc in ("ar", "en"):
    cap = open(f"/tmp/v89/ins-o-{loc}.html").read().replace("<!---->", "")
    cap = cap.replace("data-v-4df7f4c6", "data-v-1dccb1eb")
    csoup = BeautifulSoup(cap, "html.parser")
    expiry = csoup.select_one('[data-test="insured-info-userid-expiry-date"]')
    qid_label = csoup.select_one('[data-test="insured-info-userid-label"]').get_text(strip=True)
    base_html = open(BASE + f"observed-{loc}-insured-company.html").read()
    soup = BeautifulSoup(base_html, "html.parser")
    main = soup.find("main")
    main["data-source-branch"] = "personal"
    # company name field -> expiry date field
    company = soup.select_one('[data-test="insured-info-company-form-root"]')
    for inp in expiry.select("input"):
        inp.attrs.pop("value", None)
        inp.attrs.pop("style", None)
        inp["data-local-field"] = "expiry"
        inp["data-private"] = "true"
        inp["maxlength"] = "10"
    for tag in expiry.find_all(True):
        tag.attrs.pop("style", None) if tag.name == "input" else None
    # The capture was taken while the source still showed its loading state
    # (disabled input + loading-overlay wrapper); the settled page is enabled.
    for tag in expiry.find_all(True):
        for a in ("disabled", "aria-disabled"):
            tag.attrs.pop(a, None)
        cls = tag.get("class")
        if cls:
            tag["class"] = [c for c in cls if "loading-overlay" not in c and c != "ds-base-input__wrapper--disabled"]
    expiry_clone = BeautifulSoup(str(expiry), "html.parser").find()
    company.replace_with(expiry_clone)
    # QID label
    lab = soup.select_one('[data-test="insured-info-userid-label"]')
    lab.string = qid_label
    uid = soup.select_one('input[data-test="insured-info-userid"]')
    uid["inputmode"] = "numeric"
    uid["maxlength"] = "11"
    # keep ?-button of the expiry field accessible
    # "?" next to the expiry field opens a modal like the source (title/desc/image)
    import base64, copy
    vin_modal = soup.select_one('[data-local-modal="insured-vin-help"]')
    vin_btn = soup.select_one('[data-local-modal-open="insured-vin-help"]')
    exp_modal = copy.copy(vin_modal)
    for el in [exp_modal] + list(exp_modal.select('[data-local-modal-close]')):
        if el.get("data-local-modal"): el["data-local-modal"] = "insured-expiry-help"
        if el.get("data-local-modal-close"): el["data-local-modal-close"] = "insured-expiry-help"
    exp_modal.select_one(".ds-modal__header-title").string = qid_label_modal[loc][0]
    exp_modal.select_one(".istimara-popup__desc").string = qid_label_modal[loc][1]
    png = base64.b64encode(open("/home/ubuntu/qichome/reference/qid-expiry-date.png", "rb").read()).decode()
    exp_modal.select_one("img")["src"] = "data:image/png;base64," + png
    vin_modal.insert_after(exp_modal)
    hint = soup.select_one(".insured-info__date-hint")
    for k, v in vin_btn.attrs.items():
        if k.startswith("data-local-modal-open") or k in ("role", "tabindex", "aria-haspopup"):
            hint[k] = v
    hint["data-local-modal-open"] = "insured-expiry-help"
    hint["aria-label"] = qid_label_modal[loc][0]
    hint["role"] = "button"
    hint["tabindex"] = "0"
    # v94: Gender + Full name, revealed after the first valid Continue (source behaviour).
    after = BeautifulSoup(open("/tmp/v89/ins-o-after.html").read().replace("<!---->", "").replace("data-v-4df7f4c6", "data-v-1dccb1eb"), "html.parser")
    gender = BeautifulSoup(str(after.select_one('[data-test="insured-info-gender"]')), "html.parser").find()
    name = BeautifulSoup(str(after.select_one('[data-test="personal-information-name-root"]')), "html.parser").find()
    labels = {"ar": ("الجنس", "اسمك الكامل", ("ذكر", "أنثى")), "en": ("Gender", "Full name", ("Male", "Female"))}[loc]
    for el in (gender, name):
        for tag in [el] + el.find_all(True):
            if tag.name == "input":
                tag.attrs.pop("value", None)
                tag.attrs.pop("style", None)
            tag.attrs.pop("style", None) if tag.name != "input" else None
            cls = tag.get("class")
            if cls:
                tag["class"] = [c for c in cls if "loading-overlay" not in c and not c.endswith("--error")]
        for ul in el.select("ul.ds-errors-list"):
            ul.decompose()
    gender.select_one("label").string = labels[0]
    name.select_one("label").string = labels[1]
    ginput = gender.select_one("input")
    ginput["data-local-field"] = "gender"
    ginput["data-private"] = "true"
    ninput = name.select_one("input")
    ninput["data-local-field"] = "fullName"
    ninput["data-private"] = "true"
    ninput["maxlength"] = "60"
    gender["data-local-reveal"] = "personal-extra"
    gender["hidden"] = ""
    gender["style"] = "display:none"
    gender.select_one(".ds-base-select__arrow")["data-local-gender-arrow"] = ""
    for i, text in enumerate(labels[2]):
        pass
    # name block: the source nests it in sentry-mask wrappers; keep only the field root.
    name["data-local-reveal"] = "personal-extra"
    name["hidden"] = ""
    name["style"] = "display:none;--v737d2f34:auto"
    gender["data-local-gender-options"] = "|".join(labels[2])
    expiry_clone.insert_after(gender)
    gender.insert_after(name)
    out = str(soup)
    open(BASE + f"observed-{loc}-insured-personal.html", "w").write(out)
    print(loc, len(out), qid_label)

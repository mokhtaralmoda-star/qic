# v99 accidents quote insured list (source: reference/v47-accidents-quote/module-56521.source.js, QuoteInsuredMember)
- p > span: `${member.firstName} ${member.lastName}`
- li: isPolicyHolder (member.id==="0") ? $t(qic_quote_policy_holder) : member.relationName
- li only if formattedDateOfBirth: `${$t(qic_user_dob)}: dd.MM.yyyy`
- li only if passportNo||qatar_id: `${$t(qic_quote_member_qid)}: value`
- li only if genderName: `${$t(qic_quote_member_gender)}: name`
- li only if nationalityName: `${$t(qic_quote_member_nationality)}: name`
User report 2026-11-29: local list showed "—" for every row; must show entered data.

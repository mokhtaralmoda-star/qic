# v81 Classic limits «المزيد» (user request 2026-11-27 02:11 "طابقها مع الاصل")
User screenshot: published /ar/life-classic/flow/limits, More drawer shows the local "unavailable" paragraph (circled) and the 4 «المزيد» links circled.
Local cause: user picked Classic on /flow/plans; lifeClassicLimitCoverRows returns rows only for plan "plus" (observed Plus amounts in reference/completion-v13/classic-limit-details/notes.md):
 652000 [150000,2000,100000,100000,300000]; 1502500 [300000,2500,200000,200000,800000]; 2503000 [400000,3000,300000,300000,1500000]; 4553500 [750000,3500,400000,400000,3000000]
 order: الوفاة المفاجئة, نفقات الإعادة إلى الوطن, العجز الكلي الدائم, الوفاة لأسباب طبيعية, الوفاة في وسائل النقل العامة أو الطائرات.
Source: covers[] come from service (coverName/coverDescription/coverAmount via getNormalizedPolicies); no static Classic data. Classic limits/prices never observed.
Files: client/src/lib/life-classic-limit-info-markup.ts, life-classic-limit-cover-reference.ts, life-classic-flow-limits-controls.ts, life-classic-reference-flow.ts

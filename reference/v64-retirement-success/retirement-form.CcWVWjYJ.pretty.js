const __vite__mapDeps = (
  i,
  m = __vite__mapDeps,
  d = m.f ||
    (m.f = [
      "./DMCxs9Iq.js",
      "./CfAChHX9.js",
      "./y6JbQM0p.js",
      "./QlmBadge.vuo51U7n.css",
    ]),
) => i.map((i) => d[i]);
(function () {
  try {
    var e =
      typeof window < `u`
        ? window
        : typeof global < `u`
          ? global
          : typeof globalThis < `u`
            ? globalThis
            : typeof self < `u`
              ? self
              : {};
    e.SENTRY_RELEASE = { id: `release-13eb2dba` };
    var t = new e.Error().stack;
    t &&
      ((e._sentryDebugIds = e._sentryDebugIds || {}),
      (e._sentryDebugIds[t] = `2abad477-4734-41c0-9be5-efe128e63ef6`),
      (e._sentryDebugIdIdentifier = `sentry-dbid-2abad477-4734-41c0-9be5-efe128e63ef6`));
  } catch {}
})();
import { a as e, i as t, n, r, t as i } from "./EGR6Y2Se.js";
import { t as a } from "./BAQE24aV.js";
import { t as o } from "./iBlddSKN.js";
import {
  C as s,
  Ct as c,
  Gt as l,
  H as u,
  M as d,
  P as f,
  S as p,
  Yt as m,
  b as h,
  d as g,
  dt as _,
  f as v,
  gt as y,
  h as b,
  it as x,
  m as S,
  p as C,
  r as w,
  tt as T,
  x as E,
} from "./CfAChHX9.js";
import { t as D } from "./__InN0b2.js";
import { t as O } from "./D6FLJa1A.js";
import { p as k } from "./DFpaSGje.js";
import { r as A, t as j } from "./C91C6xOw.js";
import { i as ee } from "./DmCRVGcZ.js";
import { t as M } from "./CNuPY1WU.js";
import { n as te, t as ne } from "./BVAT_6UL.js";
import { t as re } from "./BN9AYWAS.js";
import { t as ie } from "./CSovlqSE.js";
import { i as N, l as ae, s as oe } from "./_CnsRAuH.js";
import { n as se, t as ce } from "./DrmS4leG.js";
import { t as P } from "./DGoOTDGZ.js";
import { n as F } from "./CdGhgOyn.js";
import { n as le, t as ue } from "./6x6YlViX.js";
import { t as de } from "./DQEdXOlg.js";
import { t as I } from "./DIv03c-5.js";
import { t as fe } from "./C--RRUjO.js";
import { ft as L } from "./C1tPBOd7.js";
import { l as R } from "./BRn8bsGT.js";
import { t as pe } from "./BXQtyFfB.js";
import { c as me, n as z } from "./CX0cT9-S.js";
import "./Dh7Ke71L.js";
import { m as he } from "./BSqQ3eTW.js";
import { n as B, r as ge, t as V } from "./R-DFCeHJ.js";
import { t as H } from "./y6JbQM0p.js";
import { t as U } from "./CSYTPUmI.js";
import { t as W } from "./PS3TPd_F.js";
var G = new URL(`vault.Bp8pRouh.webp`, import.meta.url).href,
  K = new URL(`vault.-yzr-gBE.png`, import.meta.url).href,
  _e = { key: 0, class: `grid-group-small` },
  ve = { class: `grid-list-xs form-wrapper__inputs` },
  ye = { class: `input--rtl` },
  be = { class: `form-wrapper__buttons` },
  xe = { key: 1, class: `form-wrapper__buttons-text-error text-small-regular` },
  Se = { class: `form-wrapper__policy-agreements` },
  Ce = { class: `footnote-regular` },
  we = { class: `form-wrapper__footer text-small-regular` },
  Te = { key: 0, class: `retirement-form grid-group-small` },
  Ee = {
    class: `retirement-form__state-icon retirement-form__state-icon--success`,
  },
  De = { class: `retirement-form__body` },
  Oe = { class: `retirement-form__header heading-3` },
  ke = { class: `retirement-form__subheader text-regular` },
  Ae = { class: `retirement-form__buttons` },
  je = { key: 0, class: `retirement-form grid-group-small` },
  Me = {
    class: `retirement-form__state-icon retirement-form__state-icon--success`,
  },
  Ne = { class: `retirement-form__body` },
  Pe = { class: `retirement-form__header heading-5` },
  Fe = { class: `retirement-form__buttons` },
  Ie = {
    class: `retirement-form__state-icon retirement-form__state-icon--error`,
  },
  Le = { class: `retirement-form__body` },
  Re = { class: `retirement-form__header heading-3` },
  ze = { class: `retirement-form__subheader text-regular` },
  Be = { class: `retirement-form__buttons` },
  q = Object.assign(
    H(
      s({
        __name: `RetirementForm`,
        props: {
          isMainForm: { type: Boolean, default: !1 },
          title: { default: `landing.life.education.phone_form.header` },
          submitButtonText: {
            default: `landing.life.education.phone_form.get_quote.button`,
          },
        },
        setup(e, { expose: t }) {
          let { timeToResendInSeconds: n, formattedErrorMessage: r } = le(),
            { createNetworkErrorHandler: i } = ue(),
            a = i(),
            o = ae(he.PERSONAL_ACCOUNT_LOGIN),
            { t: s, locale: p } = L(),
            D = e,
            N = y(``),
            P = y(``),
            I = y(``),
            z = y(!1),
            B = y(),
            V = y(null),
            H = y({}),
            U = y(!1),
            W = y(!1),
            G = y(!1),
            K = y(!1),
            q = y(Date.now()),
            J = k(),
            {
              required: Y,
              expandedEmailValidator: Ve,
              phoneValidator: He,
              fullNameRules: Ue,
            } = fe(),
            We = g(() => ({
              name: { required: Y, ...Ue },
              phone: { ...He },
              email: { ...Ve },
              isPrivacyPolicyAgreed: {
                required: se.withMessage(
                  s(`life_and_medical.privacy_policy.check_out.error`),
                  () => z.value,
                ),
              },
            })),
            X = ce(We, {
              name: N,
              phone: P,
              email: I,
              isPrivacyPolicyAgreed: z,
            }),
            Ge = () => (
              X.value.$touch(),
              (H.value = {}),
              [`name`, `phone`, `email`, `isPrivacyPolicyAgreed`].forEach(
                (e) => {
                  X.value[e].$error &&
                    (H.value[e] = X.value[e].$errors[0].$message);
                },
              ),
              !X.value.$invalid
            ),
            Z = async () => {
              if (G.value || !Ge()) return;
              G.value = !0;
              let e = {
                  mobileNo: P.value.replace(/\s/g, ``),
                  fullname: N.value,
                  email: I.value,
                  productType: `lifeinvestretirement`,
                  phone_number: P.value,
                },
                { error: t } = await oe().life.sendLead(
                  e,
                  me.productCodes.retirement,
                );
              if (!t.value) ((U.value = !1), (K.value = !0));
              else {
                var r, i;
                if (
                  ((r = t.value) == null || (r = r.cause) == null
                    ? void 0
                    : r.httpStatus) === `429`
                )
                  return J.push(`/${p.value}/error-429`);
                ((W.value =
                  ((i = t.value) == null || (i = i.cause) == null
                    ? void 0
                    : i.errorCode) === `lead_already_exist`),
                  W.value || a(t.value.cause),
                  await d(),
                  (U.value = !n.value));
              }
              G.value = !1;
            },
            Ke = async () => {
              (await Z(),
                Object.keys(H.value).length ||
                  (D.isMainForm
                    ? await F(`click_btn`, {
                        ...R,
                        btn_title: `get_quote`,
                        section: `hero_block`,
                        phone_number: P.value,
                        email: I.value,
                      })
                    : await F(`request_call`, {
                        ...R,
                        place: `popup_request_callback`,
                        phone: ge(P.value.replace(/\D/g, ``)),
                        phone_number: P.value,
                        email: I.value,
                      })));
            },
            qe = async () => {
              (await F(`try_again`, R), await Z());
            },
            Q = () => {
              (X.value.$reset(),
                (N.value = ``),
                (H.value = {}),
                (U.value = !1),
                (G.value = !1),
                (K.value = !1),
                (W.value = !1),
                $());
            },
            Je = () => {
              F(`to_privacy_policy`, R);
            },
            Ye = () => {
              var e;
              ((e = V.value) == null ||
                e.scrollIntoView({ behavior: `smooth`, block: `center` }),
                setTimeout(() => {
                  var e;
                  return (e = B.value) == null ? void 0 : e.focus();
                }, 300));
            };
          T(z, (e) => {
            e && (H.value.isPrivacyPolicyAgreed = null);
          });
          let $ = () => {
            var e;
            ((P.value =
              ((e = o.getByKey(`phone`)) == null ? void 0 : e.phone) || ``),
              (I.value = o.getByKey(`email`, ``)));
          };
          return (
            f(() => {
              $();
            }),
            t({ focusInput: Ye }),
            (t, i) => (
              u(),
              b(
                `div`,
                { ref_key: `formSection`, ref: V, class: `form-wrapper` },
                [
                  E(
                    O,
                    { name: `fade` },
                    {
                      default: x(() => {
                        var a;
                        return [
                          (!c(U) && !c(K)) || (!c(K) && c(n))
                            ? (u(),
                              b(`div`, _e, [
                                v(
                                  `h4`,
                                  {
                                    class: l([
                                      `form-wrapper__header`,
                                      `heading-4`,
                                      {
                                        "form-wrapper__header--main":
                                          e.isMainForm,
                                      },
                                    ]),
                                  },
                                  m(t.$t(D.title)),
                                  3,
                                ),
                                v(`div`, ve, [
                                  v(`div`, ye, [
                                    E(
                                      c(re),
                                      {
                                        ref_key: `nameInputRef`,
                                        ref: B,
                                        modelValue: c(N),
                                        "onUpdate:modelValue":
                                          i[0] ||
                                          (i[0] = (e) =>
                                            _(N) ? (N.value = e) : null),
                                        label: t.$t(`full_name.placeholder`),
                                        required: ``,
                                        errors: c(H).name,
                                        "mask-config": c(ne),
                                      },
                                      null,
                                      8,
                                      [
                                        `modelValue`,
                                        `label`,
                                        `errors`,
                                        `mask-config`,
                                      ],
                                    ),
                                  ]),
                                  E(
                                    c(ie),
                                    {
                                      modelValue: c(P),
                                      "onUpdate:modelValue":
                                        i[1] ||
                                        (i[1] = (e) =>
                                          _(P) ? (P.value = e) : null),
                                      "country-lock": ``,
                                      "country-iso": `QA`,
                                      errors: [
                                        ...c(X).phone.$errors.map(
                                          ({ $message: e }) =>
                                            (`unref` in t ? t.unref : c(c))(e),
                                        ),
                                      ][0],
                                    },
                                    null,
                                    8,
                                    [`modelValue`, `errors`],
                                  ),
                                  e.isMainForm
                                    ? (u(),
                                      C(
                                        c(te),
                                        {
                                          key: 0,
                                          modelValue: c(I),
                                          "onUpdate:modelValue":
                                            i[2] ||
                                            (i[2] = (e) =>
                                              _(I) ? (I.value = e) : null),
                                          label: t.$t(
                                            `qic.common.email.placeholder`,
                                          ),
                                          errors: c(H).email,
                                        },
                                        null,
                                        8,
                                        [`modelValue`, `label`, `errors`],
                                      ))
                                    : S(``, !0),
                                ]),
                                v(`div`, be, [
                                  c(n)
                                    ? (u(),
                                      C(de, { key: 0, text: c(r) }, null, 8, [
                                        `text`,
                                      ]))
                                    : S(``, !0),
                                  c(H).isPrivacyPolicyAgreed
                                    ? (u(),
                                      b(
                                        `span`,
                                        xe,
                                        m(c(H).isPrivacyPolicyAgreed),
                                        1,
                                      ))
                                    : S(``, !0),
                                  v(`div`, Se, [
                                    E(
                                      c(ee),
                                      {
                                        id: `privacyPolicyAgreedId-${c(q)}`,
                                        modelValue: c(z),
                                        "onUpdate:modelValue":
                                          i[3] ||
                                          (i[3] = (e) =>
                                            _(z) ? (z.value = e) : null),
                                        name: `privacyPolicyAgreed`,
                                        size: `small`,
                                        error: !!(
                                          (a = c(H)) != null &&
                                          a.isPrivacyPolicyAgreed
                                        ),
                                      },
                                      null,
                                      8,
                                      [`id`, `modelValue`, `error`],
                                    ),
                                    v(
                                      `span`,
                                      Ce,
                                      m(
                                        t.$t(
                                          `life_and_medical.privacy_policy.check_out.button`,
                                        ),
                                      ),
                                      1,
                                    ),
                                  ]),
                                  E(
                                    c(j),
                                    {
                                      "icon-after-content": `arrow-narrow-right`,
                                      size: `medium`,
                                      loading: c(G),
                                      disabled: !!c(n),
                                      onClick: Ke,
                                    },
                                    {
                                      default: x(() => [
                                        h(m(t.$t(D.submitButtonText)), 1),
                                      ]),
                                      _: 1,
                                    },
                                    8,
                                    [`loading`, `disabled`],
                                  ),
                                ]),
                                v(`div`, we, [E(pe, { onClickLink: Je })]),
                              ]))
                            : S(``, !0),
                        ];
                      }),
                      _: 1,
                    },
                  ),
                  E(
                    O,
                    { name: `fade` },
                    {
                      default: x(() => [
                        !c(U) && c(K)
                          ? (u(),
                            b(`div`, Te, [
                              v(`div`, Ee, [
                                E(
                                  c(A),
                                  {
                                    name: `check`,
                                    color: c(M).icn.srf.successGreen,
                                  },
                                  null,
                                  8,
                                  [`color`],
                                ),
                              ]),
                              v(`div`, De, [
                                v(
                                  `div`,
                                  Oe,
                                  m(t.$t(`callback_sent_popup.heading`)),
                                  1,
                                ),
                                v(
                                  `div`,
                                  ke,
                                  m(t.$t(`callback_sent_popup.subheading`)),
                                  1,
                                ),
                              ]),
                              v(`div`, Ae, [
                                E(
                                  c(j),
                                  {
                                    size: `medium`,
                                    class: `retirement-form__button`,
                                    variant: `outline`,
                                    onClick: Q,
                                  },
                                  {
                                    default: x(() => [
                                      h(m(t.$t(`qic.close.button`)), 1),
                                    ]),
                                    _: 1,
                                  },
                                ),
                              ]),
                            ]))
                          : S(``, !0),
                      ]),
                      _: 1,
                    },
                  ),
                  E(
                    O,
                    { name: `fade` },
                    {
                      default: x(() => [
                        c(U) && !c(K) && !c(n)
                          ? (u(),
                            b(`div`, je, [
                              c(W)
                                ? (u(),
                                  b(
                                    w,
                                    { key: 0 },
                                    [
                                      v(`div`, Me, [
                                        E(
                                          c(A),
                                          {
                                            name: `check`,
                                            color: c(M).icn.srf.successGreen,
                                          },
                                          null,
                                          8,
                                          [`color`],
                                        ),
                                      ]),
                                      v(`div`, Ne, [
                                        v(
                                          `div`,
                                          Pe,
                                          m(
                                            t.$t(
                                              `landing.medical.lead_exist_confirmation`,
                                            ),
                                          ),
                                          1,
                                        ),
                                      ]),
                                      v(`div`, Fe, [
                                        E(
                                          c(j),
                                          {
                                            size: `medium`,
                                            class: `retirement-form__button`,
                                            variant: `outline`,
                                            onClick: Q,
                                          },
                                          {
                                            default: x(() => [
                                              h(m(t.$t(`qic.close.button`)), 1),
                                            ]),
                                            _: 1,
                                          },
                                        ),
                                      ]),
                                    ],
                                    64,
                                  ))
                                : (u(),
                                  b(
                                    w,
                                    { key: 1 },
                                    [
                                      v(`div`, Ie, [
                                        E(
                                          c(A),
                                          {
                                            name: `x-close`,
                                            color: c(M).icn.srf.errorRed,
                                          },
                                          null,
                                          8,
                                          [`color`],
                                        ),
                                      ]),
                                      v(`div`, Le, [
                                        v(
                                          `div`,
                                          Re,
                                          m(t.$t(`qic.server_error.heading`)),
                                          1,
                                        ),
                                        v(
                                          `div`,
                                          ze,
                                          m(
                                            t.$t(`qic.server_error.subheading`),
                                          ),
                                          1,
                                        ),
                                      ]),
                                      v(`div`, Be, [
                                        E(
                                          c(j),
                                          {
                                            size: `medium`,
                                            class: `retirement-form__button`,
                                            loading: c(G),
                                            onClick: qe,
                                          },
                                          {
                                            default: x(() => [
                                              h(
                                                m(t.$t(`qic.try_again.button`)),
                                                1,
                                              ),
                                            ]),
                                            _: 1,
                                          },
                                          8,
                                          [`loading`],
                                        ),
                                        E(
                                          c(j),
                                          {
                                            size: `medium`,
                                            class: `retirement-form__button`,
                                            variant: `outline`,
                                            onClick: Q,
                                          },
                                          {
                                            default: x(() => [
                                              h(m(t.$t(`qic.close.button`)), 1),
                                            ]),
                                            _: 1,
                                          },
                                        ),
                                      ]),
                                    ],
                                    64,
                                  )),
                            ]))
                          : S(``, !0),
                      ]),
                      _: 1,
                    },
                  ),
                ],
                512,
              )
            )
          );
        },
      }),
      [[`__scopeId`, `data-v-cca88250`]],
    ),
    { __name: `LandingFormsRetirementForm` },
  ),
  J = p(() =>
    U(
      () => import(`./DMCxs9Iq.js`).then((e) => e.default || e),
      __vite__mapDeps([0, 1, 2, 3]),
      import.meta.url,
    ),
  ),
  Y = G,
  Ve = { class: `offer-retirement` },
  He = { class: `offer-retirement__wrapper` },
  Ue = { class: `offer-retirement__content` },
  We = { class: `offer-retirement__texts` },
  X = { class: `display-hero` },
  Ge = { class: `paragraph-large offer-retirement__annotation` },
  Z = { class: `offer-retirement__form` },
  Ke = Object.assign(
    H(
      s({
        __name: `OfferRetirement`,
        setup(e, { expose: t }) {
          let n = y();
          return (
            t({
              focusInput: () => {
                var e;
                (e = n.value) == null || e.focusInput();
              },
            }),
            (e, t) => {
              let r = J;
              return (
                u(),
                b(`section`, Ve, [
                  v(`div`, He, [
                    v(`div`, Ue, [
                      E(r),
                      v(`div`, We, [
                        v(`h1`, X, m(e.$t(`life_retirement.meta.header`)), 1),
                        v(
                          `div`,
                          Ge,
                          m(e.$t(`landing.life.retirement.annotation`)),
                          1,
                        ),
                      ]),
                      t[0] ||
                        (t[0] = v(
                          `div`,
                          { class: `offer-retirement__overlay` },
                          null,
                          -1,
                        )),
                    ]),
                    v(`div`, Z, [
                      E(
                        q,
                        { ref_key: `formRef`, ref: n, "is-main-form": !0 },
                        null,
                        512,
                      ),
                    ]),
                    t[1] ||
                      (t[1] = v(
                        `div`,
                        { class: `offer-retirement__image` },
                        [
                          v(`picture`, null, [
                            v(`source`, { srcset: Y, type: `image/webp` }),
                            v(`img`, {
                              src: K,
                              class: `offer-retirement__image-vault`,
                              alt: `Secure your child's future`,
                              fetchpriority: `high`,
                            }),
                          ]),
                        ],
                        -1,
                      )),
                  ]),
                ])
              );
            }
          );
        },
      }),
      [[`__scopeId`, `data-v-a1a68adc`]],
    ),
    { __name: `LandingOffersOfferRetirement` },
  ),
  qe = { class: `retirement` },
  Q = { class: `retirement__offers` },
  Je = { class: `retirement__example` },
  Ye = { class: `retirement__benefits` },
  $ = { class: `retirement__benefits-annotation footnote-regular` },
  Xe = { class: `retirement__benefits-button-wrapper` },
  Ze = { class: `retirement__faq` },
  Qe = { class: `retirement__customer-care` },
  $e = H(
    s({
      __name: `retirement-insurance`,
      setup(s) {
        let { t: d } = L(),
          { isRtl: f } = I(),
          { locale: p } = L();
        N(p.value, `retirement-insurance`);
        let g = y(),
          _ = Array.from(
            { length: 3 },
            (e, t) =>
              `landing.life.retirement.for_example_block.description_2.point_${t + 1}`,
          ),
          S = () => {
            var e;
            (e = g.value) == null || e.focusInput();
          },
          C = () => {
            (F(`click_btn`, {
              ...R,
              btn_title: `get_quote`,
              section: `key_benefits`,
            }),
              S());
          };
        return (s, y) => {
          let S = t,
            T = e,
            O = r,
            k = i,
            A = n,
            ee = a,
            M = o;
          return (
            u(),
            b(
              w,
              null,
              [
                E(A, null, {
                  default: x(() => [
                    E(k, null, {
                      default: x(() => [
                        E(S, { property: `og:type`, content: `website` }),
                        E(
                          S,
                          {
                            property: `og:image`,
                            content: (`ogImageUrl` in s ? s.ogImageUrl : c(D))(
                              `retirement-${c(p)}.png`,
                            ),
                          },
                          null,
                          8,
                          [`content`],
                        ),
                        E(S, { name: `robots`, content: `index, follow` }),
                        E(
                          T,
                          { itemprop: `headline` },
                          {
                            default: x(() => [
                              h(m(s.$t(`life_retirement.meta.title`)), 1),
                            ]),
                            _: 1,
                          },
                        ),
                        E(
                          S,
                          {
                            property: `og:title`,
                            content: s.$t(`life_retirement.meta.title`),
                          },
                          null,
                          8,
                          [`content`],
                        ),
                        E(
                          S,
                          {
                            itemprop: `description`,
                            property: `og:description`,
                            name: `description`,
                            content: s.$t(`life_retirement.meta.description`),
                          },
                          null,
                          8,
                          [`content`],
                        ),
                        E(
                          S,
                          {
                            property: `og:url`,
                            content: `https://qic.online/${c(p)}/retirement-insurance`,
                          },
                          null,
                          8,
                          [`content`],
                        ),
                        E(
                          O,
                          {
                            rel: `canonical`,
                            href: `https://qic.online/${c(p)}/retirement-insurance`,
                          },
                          null,
                          8,
                          [`href`],
                        ),
                        E(O, {
                          rel: `alternate`,
                          hreflang: `ar`,
                          href: `https://qic.online/ar/retirement-insurance`,
                        }),
                        E(O, {
                          rel: `alternate`,
                          hreflang: `en`,
                          href: `https://qic.online/en/retirement-insurance`,
                        }),
                        E(
                          O,
                          { rel: `preload`, as: `image`, href: c(K) },
                          null,
                          8,
                          [`href`],
                        ),
                      ]),
                      _: 1,
                    }),
                  ]),
                  _: 1,
                }),
                v(
                  `main`,
                  { class: l([`main main--products`, { rtl: c(f) }]) },
                  [
                    E(Ke, { ref_key: `offerRetirementRef`, ref: g }, null, 512),
                    v(`div`, qe, [
                      v(`div`, Q, [
                        E(
                          B,
                          {
                            title: s.$t(
                              `landing.life.retirement.results_block.title`,
                            ),
                            "include-type": `retirement_1`,
                          },
                          null,
                          8,
                          [`title`],
                        ),
                      ]),
                      v(`div`, Je, [
                        E(
                          V,
                          {
                            header: `landing.life.retirement.for_example_block.header`,
                            subheader: `landing.life.retirement.for_example_block.description_1`,
                            descriptions: c(_),
                            "footer-text": `landing.life.retirement.for_example_block.description_3`,
                          },
                          null,
                          8,
                          [`descriptions`],
                        ),
                      ]),
                      v(`div`, Ye, [
                        E(
                          B,
                          {
                            title: s.$t(
                              `landing.life.retirement.key_benefits_block.header`,
                            ),
                            "include-type": `retirement_2`,
                          },
                          {
                            "action-button": x(() => [
                              v(
                                `div`,
                                $,
                                m(
                                  s.$t(
                                    `landing.life.retirement.key_benefits_block.annotation`,
                                  ),
                                ),
                                1,
                              ),
                              v(`div`, Xe, [
                                E(
                                  c(j),
                                  {
                                    "icon-after-content": `arrow-narrow-right`,
                                    size: `medium`,
                                    variant: `outline`,
                                    class: `retirement__benefits-button`,
                                    onClick: C,
                                  },
                                  {
                                    default: x(() => [
                                      h(
                                        m(
                                          s.$t(
                                            `landing.life.education.phone_form.get_quote.button`,
                                          ),
                                        ),
                                        1,
                                      ),
                                    ]),
                                    _: 1,
                                  },
                                ),
                              ]),
                            ]),
                            _: 1,
                          },
                          8,
                          [`title`],
                        ),
                      ]),
                      v(`div`, Ze, [
                        E(
                          ee,
                          {
                            category: c(z).RETIREMENT,
                            locale: c(p),
                            "is-product-landing": !0,
                            ga: c(R),
                          },
                          null,
                          8,
                          [`category`, `locale`, `ga`],
                        ),
                      ]),
                      v(`div`, Qe, [
                        E(
                          M,
                          {
                            title: c(d)(`qic.help.customer_care.title`),
                            "whats-app": !1,
                            "phone-link-contact-key": `phonelink_qatar_life`,
                            "phone-contact-key": `phone_qatar_life`,
                            "backup-phone": c(P).QATAR_LIFE_PHONE,
                            "office-type": `qlm_branch`,
                            ga: c(R),
                          },
                          {
                            popup: x((e) => [
                              E(
                                c(W),
                                {
                                  locale: c(p),
                                  class: `retirement-popup`,
                                  "hide-controls": ``,
                                  onClose: e.close,
                                },
                                {
                                  content: x(() => [
                                    E(q, {
                                      title: `callback_popup.heading`,
                                      "submit-button-text": `qic.common.send.button`,
                                    }),
                                  ]),
                                  _: 1,
                                },
                                8,
                                [`locale`, `onClose`],
                              ),
                            ]),
                            _: 1,
                          },
                          8,
                          [`title`, `backup-phone`, `ga`],
                        ),
                      ]),
                    ]),
                  ],
                  2,
                ),
              ],
              64,
            )
          );
        };
      },
    }),
    [[`__scopeId`, `data-v-616e6c51`]],
  );
export { $e as default };

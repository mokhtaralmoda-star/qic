  Sj = ke({
    __name: "AboutProperty",
    setup(e) {
      const t = [75e3, 15e4, 25e4, 35e4, 5e5],
        { t: n, locale: a } = Bt(),
        r = ji(),
        o = La(),
        s = zi(),
        i = la(),
        l = fa(),
        c = br(),
        u = hn(),
        d = q(!1),
        f = q(!1),
        p = q(!1),
        m = q(c.role ?? void 0),
        v = q(l.address || ""),
        _ = q(c.cost || ""),
        g = q(l.policyStartDate),
        { required: y } = Uc(),
        b = V(() => ({
          selectedRole: { required: y },
          address: { required: y },
          cost: { required: y },
          policyDate: { required: y },
        })),
        { v$: S, errors: I } = Ji(b.value, {
          selectedRole: m,
          address: v,
          cost: _,
          policyDate: g,
        }),
        $ = V(() => {
          const U = new Date(g.value);
          return (U.setDate(g.value.getDate() + 364), U);
        }),
        k = q(!1),
        O = () => (k.value = !0),
        x = () => (k.value = !1),
        G = async () => {
          var U;
          try {
            ((p.value = !0),
              await i.requestCallback({
                phone: s.phone,
                clientType: 2,
                address: v.value,
                policyDate: Vu(g.value),
                tenantPropertyValue: cc(_.value),
                ...(i.promocode ? { promocode: i.promocode } : {}),
              }),
              o.push({ name: "RequestReceived" }));
          } catch (L) {
            (gr(L, "property_information"), o.push({ name: "ErrorPage" }));
          } finally {
            (u.clickRequestCall(
              (U = s.phone) == null ? void 0 : U.slice(-4),
              Vu(g.value),
              cc(_.value),
            ),
              (p.value = !1));
          }
        },
        te = () => {
          m.value === "owner"
            ? o.push({ name: "AboutOwnerProperty" })
            : o.push({ name: "YourCoverage" });
        },
        j = () => {
          let U = null;
          (document.querySelector(".ds-base-radio-button--error")
            ? (U = document.querySelector(".ds-base-radio-button--error"))
            : document.querySelector("ds-base-input__wrapper--error") &&
              (U = document.querySelector("ds-base-input__wrapper--error")),
            U && U.scrollIntoView({ behavior: "smooth", block: "center" }));
        },
        se = (U) => {
          const L = t.findIndex((X) => U <= X);
          return L === -1 ? 6 : L + 1;
        },
        N = async () => {
          if ((S.value.$touch(), S.value.$error)) {
            gt(j);
            return;
          }
          try {
            ((f.value = !0),
              c.setRole(m.value ?? null),
              c.setCost(_.value, !0),
              l.setAddress(v.value, !0),
              l.setPolicyStartDate(g.value, !0));
            const U = wf(_.value);
            if (U > lE && m.value === "tenant") {
              O();
              return;
            }
            (m.value === "owner" && l.setOwnerContentsValue(se(U), !0),
              await i.sendFormData({
                phone: s.phone,
                policyDate: Vu(g.value),
                address: v.value,
                contentsValue: U,
              }),
              u.clickProceed("property_information", m.value),
              te());
          } catch (U) {
            (gr(U, "property_information"), o.push({ name: "ErrorPage" }));
          } finally {
            f.value = !1;
          }
        };
      return (
        et(async () => {
          (u.viewPage("property_information"),
            r.query.addon === h4 && c.presetPoliticalViolenceAddon(),
            i.promocode && ((await i.validatePromocode()) || (d.value = !0)));
        }),
        (U, L) => (
          C(),
          z(
            Te,
            null,
            [
              ce(
                If,
                {
                  title: U.$t("tenant.property.screen_header"),
                  "with-back-btn": !1,
                  "is-loading": f.value,
                  category: m.value,
                  onContinue: N,
                },
                {
                  content: K(() => [
                    ce(
                      cj,
                      {
                        "selected-option": m.value,
                        "onUpdate:selectedOption":
                          L[0] || (L[0] = (X) => (m.value = X)),
                        "is-error": h(S).selectedRole.$error,
                        "data-test": "role-options",
                      },
                      null,
                      8,
                      ["selected-option", "is-error"],
                    ),
                    M("div", uj, [
                      ce(
                        h(Rn),
                        {
                          modelValue: v.value,
                          "onUpdate:modelValue":
                            L[1] || (L[1] = (X) => (v.value = X)),
                          label: h(n)("tenant.property.address.placeholder"),
                          "max-length": 190,
                          "mask-config": h(eE),
                          errors: h(I).address,
                          "data-test": "address-input",
                        },
                        null,
                        8,
                        ["modelValue", "label", "mask-config", "errors"],
                      ),
                      L[5] ||
                        (L[5] = M(
                          "p",
                          { class: "form-el__annotation text-small-regular" },
                          " Example: Apartment 1, Building 2, Street 3, Zone 4, Doha ",
                          -1,
                        )),
                    ]),
                    M("div", dj, [
                      M("div", fj, [
                        ce(
                          h(Rn),
                          {
                            modelValue: _.value,
                            "onUpdate:modelValue":
                              L[2] || (L[2] = (X) => (_.value = X)),
                            label: h(n)(
                              "home.about_property.home_contents_value.placeholder",
                            ),
                            "input-mode": "numeric",
                            "mask-config": h(u4),
                            errors: h(I).cost,
                            "data-test": "cost-input",
                          },
                          null,
                          8,
                          ["modelValue", "label", "mask-config", "errors"],
                        ),
                        M(
                          "p",
                          pj,
                          ie(
                            h(n)(
                              "home.about_property.home_contents_value.annotation",
                            ),
                          ),
                          1,
                        ),
                      ]),
                      M("div", mj, [
                        ce(
                          h(lc),
                          {
                            modelValue: g.value,
                            "onUpdate:modelValue":
                              L[3] || (L[3] = (X) => (g.value = X)),
                            label: h(n)(
                              "tenant.property.policy_date.placeholder",
                            ),
                            errors: h(I).policyDate,
                            "min-date": new Date(),
                            "max-date": h(yk)(new Date(), 29),
                            "calendar-props": {
                              disableMonthYearSelect: !0,
                              altPosition: void 0,
                              position: "bottom",
                            },
                            locale: h(a),
                            "container-attrs": {
                              "data-test": "policy-date-input",
                            },
                            "data-test": "policy-date-input",
                          },
                          {
                            "calendar-footer": K(() => [
                              M(
                                "div",
                                hj,
                                ie(
                                  h(n)(
                                    "tenant.property.policy_date.selector_annotation",
                                  ),
                                ) +
                                  " " +
                                  ie(h(Ii)($.value, h(a))),
                                1,
                              ),
                            ]),
                            _: 1,
                          },
                          8,
                          [
                            "modelValue",
                            "label",
                            "errors",
                            "min-date",
                            "max-date",
                            "locale",
                          ],
                        ),
                        M(
                          "p",
                          gj,
                          ie(
                            h(n)(
                              "tenant.property.policy_date.selector_annotation",
                            ),
                          ) +
                            " " +
                            ie(h(Ii)($.value, h(a))),
                          1,
                        ),
                      ]),
                    ]),
                  ]),
                  _: 1,
                },
                8,
                ["title", "is-loading", "category"],
              ),
              k.value
                ? (C(),
                  ye(
                    h(Za),
                    { key: 0, locale: h(a), "hide-controls": "", onClose: x },
                    {
                      content: K(() => [
                        M("div", vj, [
                          M("div", yj, [
                            M(
                              "h4",
                              _j,
                              ie(
                                U.$t("tenant.property.overlimit_popup.header"),
                              ),
                              1,
                            ),
                            M(
                              "span",
                              bj,
                              ie(
                                U.$t(
                                  "tenant.property.overlimit_popup.annotation",
                                ),
                              ),
                              1,
                            ),
                          ]),
                          M("div", wj, [
                            ce(
                              h(tt),
                              {
                                wide: "",
                                size: "large",
                                variant: "secondary",
                                onClick: x,
                              },
                              {
                                default: K(() => [
                                  Ee(
                                    ie(
                                      U.$t(
                                        "tenant.property.overlimit_popup.change_value_button",
                                      ),
                                    ),
                                    1,
                                  ),
                                ]),
                                _: 1,
                              },
                            ),
                            ce(
                              h(tt),
                              {
                                wide: "",
                                size: "large",
                                variant: "primary",
                                loading: p.value,
                                onClick: G,
                              },
                              {
                                default: K(() => [
                                  Ee(
                                    ie(
                                      U.$t(
                                        "tenant.property.overlimit_popup.callback_button",
                                      ),
                                    ),
                                    1,
                                  ),
                                ]),
                                _: 1,
                              },
                              8,
                              ["loading"],
                            ),
                          ]),
                        ]),
                      ]),
                      _: 1,
                    },
                    8,
                    ["locale"],
                  ))
                : le("", !0),
              d.value
                ? (C(),
                  ye(
                    h(Nc),
                    {
                      key: 1,
                      variant: "dark",
                      title: U.$t(
                        "tenant.property.discount_unavaliable.popup.text",
                      ),
                      closable: "",
                      class: "discount-toast",
                      onClose: L[4] || (L[4] = (X) => (d.value = !1)),
                    },
                    null,
                    8,
                    ["title"],
                  ))
                : le("", !0),
            ],
            64,
          )
        )
      );
    },
  }),
  Qb = ut(Sj, [["__scopeId", "data-v-f904b6b5"]]),
  Cj = { class: "building-value" },
  kj = { class: "value__title heading-6" },
  Ej = { class: "value__subtitle text-medium" },
  Tj = { class: "value__cards" },
  Pj = ke({
    __name: "AboutOwnerProperty",
    setup(e) {
      const t = La(),
        n = fa(),
        a = la(),
        r = zi(),
        { t: o } = Bt({ useScope: "global" }),
        s = q(!1),
        i = hn(),
        l = q(n.policyStartDate),
        c = q(n.address || ""),
        u = q(n.ownerPropertyValue || null),
        { required: d } = Uc(),
        f = V(() => ({
          address: { required: d },
          buildingSelectedValue: { required: d },
        })),
        { v$: p, errors: m } = Ji(f.value, {
          address: c,
          buildingSelectedValue: u,
        }),
        v = async () => {
          s.value = !0;
          try {
            (await a.requestCallback({
              phone: r.phone,
              clientType: 1,
              address: c.value,
              policyDate: Vu(l.value),
              ownerPropertyValue: u.value,
              ownerContentsValue: n.ownerContentsValue,
              ...(a.promocode ? { promocode: a.promocode } : {}),
            }),
              t.push({ name: "RequestReceived" }));
          } catch (g) {
            (gr(g, "property_information"), t.push({ name: "ErrorPage" }));
          } finally {
            s.value = !1;
          }
        },
        _ = async () => {
          (p.value.$touch(),
            !p.value.$error &&
              (n.setAddress(c.value, !0),
              n.setOwnerPropertyValue(u.value, !0),
              i.clickOwnerProceed(u.value, n.ownerContentsValue ?? null),
              await v()));
        };
      return (
        et(() => {
          i.viewPage("property_information", "owner");
        }),
        (g, y) => (
          C(),
          ye(
            If,
            {
              title: h(o)("owner.property.screen_header"),
              "is-loading": s.value,
              category: "owner",
              onContinue: _,
            },
            {
              content: K(() => {
                var b;
                return [
                  ce(
                    h(Rn),
                    {
                      modelValue: c.value,
                      "onUpdate:modelValue":
                        y[0] || (y[0] = (S) => (c.value = S)),
                      wide: "",
                      label: h(o)("owner.property.address.placeholder"),
                      "mask-config": h(eE),
                      errors: h(m).address,
                      name: "address",
                      "data-test": "address-input",
                    },
                    null,
                    8,
                    ["modelValue", "label", "mask-config", "errors"],
                  ),
                  M("div", Cj, [
                    M(
                      "span",
                      kj,
                      ie(g.$t("owner.property.building.header")),
                      1,
                    ),
                    M(
                      "span",
                      Ej,
                      ie(g.$t("owner.property.building.annotation")),
                      1,
                    ),
                    M("div", Tj, [
                      (C(),
                      z(
                        Te,
                        null,
                        Xe(6, (S) =>
                          ce(
                            h(rc),
                            {
                              key: S,
                              modelValue: u.value,
                              "onUpdate:modelValue":
                                y[1] || (y[1] = (I) => (u.value = I)),
                              size: "medium",
                              variant: "card",
                              value: S,
                              "data-test": `building-selected-radio-${S}`,
                            },
                            {
                              default: K(() => [
                                Ee(
                                  ie(
                                    h(o)(
                                      `owner.property.value_intervals.item_${S}`,
                                    ),
                                  ),
                                  1,
                                ),
                              ]),
                              _: 2,
                            },
                            1032,
                            ["modelValue", "value", "data-test"],
                          ),
                        ),
                        64,
                      )),
                    ]),
                    (b = h(m).buildingSelectedValue) != null && b.length
                      ? (C(),
                        ye(
                          h(Nc),
                          {
                            key: 0,
                            "with-icon": "",
                            subtitle: h(o)("qic.error.choose_value"),
                            variant: "error",
                          },
                          null,
                          8,
                          ["subtitle"],
                        ))
                      : le("", !0),
                  ]),
                ];
              }),
              _: 1,
            },
            8,
            ["title", "is-loading"],
          )
        )
      );
    },
  }),
  Aj = ut(Pj, [["__scopeId", "data-v-c51f9fdd"]]),

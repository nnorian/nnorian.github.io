// html-validate config for `npm run check:html` (05-spec §9 M11), run over the built dist/.
export default {
  extends: ['html-validate:recommended'],
  rules: {
    // `role="list"` on <ul>/<ol> is deliberate: WebKit drops list semantics when
    // `list-style: none` is set, and every list on the site is unstyled.
    'no-redundant-role': 'off',
    // The header has two navs with the same name (nav.aria): the inline row from `lg` and the
    // popover menu below `lg`. They are never displayed at the same time, so assistive tech only
    // ever sees one; axe's `landmark-unique` checks this at runtime on every route.
    'unique-landmark': 'off',
  },
};

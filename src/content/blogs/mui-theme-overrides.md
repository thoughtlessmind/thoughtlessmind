---
title: 'How to override MUI theme shadows (all 25), plus gradient text'
description: "MUI needs exactly 25 theme shadows. How to override a few and keep the rest, and how to make gradient text render."
date: 2026-10-07
updated: 2026-12-27
code: 'WebkitBackgroundClip'
---

`theme.shadows` must hold exactly 25 entries, one for each elevation from 0 to 24, so pad your custom shadows out to 25. Gradient text on `Typography` needs `background-clip: text`, and in a JavaScript style object the prefixed key is `WebkitBackgroundClip`, with a capital W.

The questions behind these were asked against Material UI v4 (`@material-ui/core`). Everything below is checked against `@mui/material` 9.6.0, the current release on 27 December 2026, and each section notes what changed since.

## Overriding theme shadows: all 25 entries

The question was a theme with five `shadows` entries and a console warning: "Material-UI: This elevation 4 is not implemented in the component."

`theme.shadows` is indexed by elevation. Paper's `elevation` prop accepts 0 to 24, and components pick an index by default. In 9.6.0, `AppBar` uses 4, a contained `Button` 2, `SnackbarContent` 6, `Popover` (and so `Menu`) 8, a temporary `Drawer` 16 and `Dialog` 24. Five entries leave most of those undefined. v9's version of the warning reads `MUI: The elevation provided <Paper elevation={8}> is not available in the theme.`

My answer was to fill the rest with `'none'`. The same idea in v9 and TypeScript:

```ts title="theme.ts"
import { createTheme, type Shadows } from '@mui/material/styles';

const theme = createTheme({
  shadows: [
    'none',
    '0px 15px 60px rgba(0, 0, 0, 0.25)',
    '0px 35px 60px rgba(0, 0, 0, 0.25)',
    '20px 55px 60px rgba(0, 0, 0, 0.25)',
    '10px 15px 60px rgba(0, 0, 0, 0.25)',
    ...Array(20).fill('none'),
  ] as Shadows,
});

export default theme;
```

Five custom entries plus 20 `'none'` make 25. The `as Shadows` is for TypeScript. `Shadows` is a 25-item tuple whose first item is `'none'`, and a spread array has no fixed length, so without the cast `tsc` reports "Target requires 25 element(s) but source may have fewer." On the Next.js App Router, also put `'use client';` at the top of the theme file, as MUI's Next.js guide does.

Filling with `'none'` also flattens everything that uses a higher elevation: menus, drawers and dialogs lose their shadow. To keep MUI's defaults above your own, take the tail from a default theme:

```ts title="theme.ts"
import { createTheme, type Shadows } from '@mui/material/styles';

const defaultShadows = createTheme().shadows;

const theme = createTheme({
  shadows: [
    'none',
    '0px 15px 60px rgba(0, 0, 0, 0.25)',
    '0px 35px 60px rgba(0, 0, 0, 0.25)',
    '20px 55px 60px rgba(0, 0, 0, 0.25)',
    '10px 15px 60px rgba(0, 0, 0, 0.25)',
    ...defaultShadows.slice(5),
  ] as Shadows,
});

export default theme;
```

On v4 the function was `createMuiTheme` from `@material-ui/core/styles`. v5 renamed it to `createTheme` and moved the package to `@mui/material`.

## Gradient text on Typography

This question used v4's `withStyles` with `webkitBackgroundClip: "text"`, and it didn't work as expected. My answer was one character: make it `WebkitBackgroundClip`.

CSS-in-JS libraries turn a camelCase key into a CSS property by putting a hyphen before each capital letter and lowercasing the result. Emotion, MUI's default style engine today, does exactly that. `WebkitBackgroundClip` becomes `-webkit-background-clip`. `webkitBackgroundClip` becomes `webkit-background-clip`, which has no leading hyphen and isn't a property, so the browser drops it. JSS, the v4 engine, follows the same capital-letter rule.

`withStyles` isn't in `@mui/material/styles` any more: v5 dropped JSS, and the `@mui/styles` package that kept it is deprecated on npm. In v9, use the `sx` prop:

```tsx title="GradientHeading.tsx"
import Typography from '@mui/material/Typography';

export default function GradientHeading() {
  return (
    <Typography
      variant="h3"
      sx={{
        display: 'inline-block',
        backgroundImage: 'linear-gradient(45deg, #FE6B8B 30%, #FF8E53 90%)',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
      }}
    >
      Hello world!
    </Typography>
  );
}
```

`display: 'inline-block'` fixes the question's other complaint, that the gradient changed with the element's width. `Typography` renders a block element (`<h3>` here) that spans its container, and the gradient is painted across that box, since `background-origin` defaults to `padding-box`. Inline-block shrinks the box to the text.

I keep both clip lines. Chrome and Edge only accept the unprefixed `background-clip: text` from version 120, and MUI v9 still targets Chrome 117. Emotion's prefixer would add the `-webkit-` line for you, but I'd rather see it.

To reuse the style, wrap it once with `styled`:

```tsx title="GradientText.tsx"
import { styled } from '@mui/material/styles';
import Typography from '@mui/material/Typography';

const GradientText = styled(Typography)({
  display: 'inline-block',
  backgroundImage: 'linear-gradient(45deg, #FE6B8B 30%, #FF8E53 90%)',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
});

export default GradientText;
```

`<GradientText variant="h3">` keeps every `Typography` prop. MDN's `background-clip` page asks you to check contrast with this technique, so test both ends of the gradient against the page background.

Scrollable tabs used to be the third answer here. They now have [their own post](/blogs/mui-scrollable-tabs).

## More MUI answers

- [Remove the border from an MUI TextField](/blogs/mui-textfield-remove-outline)
- [Use the MUI Link with the Next.js Link in the App Router](/blogs/mui-link-with-nextjs-link)
- [Why your MUI Divider is not showing in a flex container](/blogs/mui-divider-not-showing)
- [How to make MUI tabs scroll](/blogs/mui-scrollable-tabs)

---

I first answered these on Stack Overflow in 2021: [theme shadows](https://stackoverflow.com/a/65792931) and [gradient text](https://stackoverflow.com/a/66397215).

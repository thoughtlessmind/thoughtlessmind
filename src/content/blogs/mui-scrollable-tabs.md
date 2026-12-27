---
title: 'How to make MUI tabs scroll'
description: 'Add variant="scrollable" to MUI Tabs when they overflow. How to control the arrows, use TabList and set it for every Tabs.'
date: 2026-12-27
code: 'variant="scrollable"'
---

To make MUI tabs scroll, add `variant="scrollable"` to `Tabs`. The row then scrolls sideways, and arrow buttons appear at its ends when the tabs don't fit. Everything here is checked against `@mui/material` 9.6.0 and `@mui/lab` 9.0.0-beta.11, the current releases on 27 December 2026.

The question behind this had ten tabs in an `AppBar`, and the last ones disappeared on smaller screens. The default variant hides whatever overflows, so those tabs were there with no way to reach them by scrolling.

## Make the tabs scroll

```tsx title="SectionTabs.tsx"
import * as React from 'react';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';

const sections = Array.from({ length: 10 }, (_, i) => `Section ${i + 1}`);

export default function SectionTabs() {
  const [value, setValue] = React.useState(0);

  return (
    <Tabs
      value={value}
      onChange={(_event: React.SyntheticEvent, next: number) => setValue(next)}
      variant="scrollable"
      scrollButtons="auto"
      aria-label="Account sections"
    >
      {sections.map((label) => (
        <Tab key={label} label={label} />
      ))}
    </Tabs>
  );
}
```

## Show or hide the arrows

`scrollButtons="auto"` is the default, written out here for clarity. It shows the arrows only while the tabs overflow, and hides them below the `sm` breakpoint (600px unless you changed it). Add `scrollButtons` and `allowScrollButtonsMobile` to show them on every screen, or `scrollButtons={false}` to never show them.

## If you use TabList

My original answer put the prop on `TabList` from `@material-ui/lab` (now `@mui/lab`), and that still works: `TabList` accepts every `Tabs` prop. `@mui/lab` is still a beta for v9.

## Make every Tabs scrollable

Set it once in the theme:

```ts title="theme.ts"
import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  components: {
    MuiTabs: {
      defaultProps: {
        variant: 'scrollable',
      },
    },
  },
});

export default theme;
```

## On older versions

If you customized the arrows: v9 removed `ScrollButtonComponent` and `TabScrollButtonProps`. Use `slots.scrollButtons` and `slotProps.scrollButtons` instead.

## More MUI answers

- [Remove the border from an MUI TextField](/blogs/mui-textfield-remove-outline)
- [Why your MUI Divider is not showing in a flex container](/blogs/mui-divider-not-showing)
- [Override MUI theme shadows, plus gradient text](/blogs/mui-theme-overrides)

---

I first answered this [on Stack Overflow](https://stackoverflow.com/a/65558950) in 2021.

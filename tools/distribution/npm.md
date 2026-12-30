# %NAME%

%ABOUT%. It explores code, tries fixes in parallel and reviews changes, in one native executable of about %SIZE% KB.

```sh
npx %NAME%              # try it in a project
npm install -g %NAME%   # keep it
```

`pnpm add -g %NAME%`, `bun add -g %NAME%` and `bunx %NAME%` work too. Choose a model provider at the first start, a subscription or a local model included. `/help` explores the rest.

## What this installs

This package is a small launcher. The program is in a second package, and npm picks the one for your computer. Nothing runs during the installation, so `--ignore-scripts` is fine.

| Computer | Package |
| --- | --- |
%TARGETS%

- **Node.js** 18 or later starts the launcher. From 22.15 it replaces itself with the program, so no Node.js process stays. Before that, and on Windows, it waits next to it.
- **Linux** needs libcurl 4, which most systems have. In a small container, run `apt install libcurl4 ca-certificates` or `apk add libcurl ca-certificates`.
- **Previews** get less testing. On Windows, commands run without a sandbox by default.

Update with `npm install -g %NAME%@latest`. To start without Node.js in between, use the [installer](%SITE%/install.md).

[Website](%SITE%) · [Guide](%REPO%/blob/main/GUIDE.md) · [Source](%REPO%) · [Report a bug](%REPO%/issues)

# %NAME%

%ABOUT%. It explores code, tries fixes in parallel and reviews changes, in one native executable of about %SIZE% KB.

```sh
uvx %PYPI%              # try it in a project
uv tool install %PYPI%  # keep it, or: pipx install %PYPI%
```

Installed, the command is `%NAME%`. Choose a model provider at the first start, a subscription or a local model included. `/help` explores the rest.

The wheels hold the program itself, and no Python runs when it starts. They exist for macOS 15 or later on Apple silicon, for x86-64 and ARM64 Linux with glibc 2.34 or later, and as a preview for Alpine Linux. There is no source distribution.

Linux needs libcurl 4, which most systems have. In a small container, run `apt install libcurl4 ca-certificates` or `apk add libcurl ca-certificates`.

Update with `uv tool upgrade %PYPI%` or `pipx upgrade %PYPI%`. There are [other ways to install it](%SITE%/install.md).

[Website](%SITE%) · [Guide](%REPO%/blob/main/GUIDE.md) · [Source](%REPO%) · [Report a bug](%REPO%/issues)

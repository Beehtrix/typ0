# Package a release

`build.py` makes the npm packages, Python wheels, Debian archives and the recipes for Homebrew, Arch and Nix from the files of a release. It runs offline, never starts the programs, and never contacts a registry. Use Python 3.9+ from a trusted checkout of the same release tag, in the main folder of the repository.

```sh
version=$(sed -n 's/^pub const VERSION: str = "\(.*\)"$/\1/p' src/main.blood)
gh release download "v$version" -R galfrevn/typ0 -D build/release
(cd build/release && shasum -a 256 -c SHA256SUMS)
gh attestation verify build/release/SHA256SUMS -R galfrevn/typ0 --signer-workflow galfrevn/typ0/.github/workflows/release.yml
out=$(python3 tools/distribution/build.py build/release)
```

The checksums find a damaged file, and the attestation says that the release workflow made them. The script needs the programs for macOS, Linux, Alpine and Windows. It stops when one is missing, does not match its checksum, is a link or has 358,400 bytes or more. What it writes to `build/distribution/<version>/` replaces an earlier run. Each package holds the program of the release, byte for byte.

## npm

| Package | Holds |
| --- | --- |
| `typ0` | [launcher.js](launcher.js), and the others as optional dependencies at the same version |
| `typ0-darwin-arm64` | the program for macOS 15 or later |
| `typ0-linux-x64`, `typ0-linux-arm64` | the programs for glibc |
| `typ0-linux-x64-musl`, `typ0-linux-arm64-musl` | the Alpine previews |
| `typ0-win32-x64`, `typ0-win32-arm64` | the Windows previews |

npm, pnpm and Bun install only the program whose `os`, `cpu` and `libc` match, and no script runs. For an installer that ignores `libc` and brings two programs, the launcher takes the one with the loader that Node.js itself has.

From Node.js 22.15 and 23.11 on, except on Windows, the launcher replaces itself with the program through [`process.execve`](https://nodejs.org/api/process.html#processexecvefile-args-env). The process, its terminal, signals and exit code are then the program's own, and no memory of Node.js stays. Elsewhere it starts the program, passes on SIGINT, SIGTERM and SIGHUP and ends the way it did. On an Apple M3 Pro this takes the first screen from 7 to 38 ms, nearly all of it the start of Node.js. The idle memory stays at 2.4 MB, or goes to 42 MB where Node.js has to wait.

Try the archives without a registry, in an empty folder. As optional dependencies, those for other computers are left out.

```sh
npm install --ignore-scripts --save-optional "$out"/*.tgz
npx --no -- typ0 --version
```

## PyPI

**The project is `typ0-cli`, not `typ0`.** PyPI compares names with `0` and `o` as the same letter, and refuses one that is [too similar](https://docs.pypi.org/project-management/choosing-a-name/) to an existing project. There is one called `typo`. The command is still `typ0`, and `typ0-cli` starts it too, so that `uvx typ0-cli` works. If PyPI ever makes an exception, change `pypi` in `build.py` and the name in `packages.yml`.

```sh
uvx twine check --strict "$out"/*.whl
uvx --no-index --find-links "$out" typ0-cli --version
```

The platform tags say what the program needs, and `packages.yml` tries each of them.

- **manylinux_2_34.** The packed file is static and shows nothing, so the program inside was unpacked and its dynamic segment read. On both architectures it needs only libc and libm (ARM64 also names the loader), and its newest symbols have the version `GLIBC_2.34`, among them `__libc_start_main`, `dlopen` and `pthread_create`. That is Ubuntu 22.04, Debian 12, RHEL 9 and later. The x86-64 program also needs a processor with SSE4.1 and POPCNT.
- **musllinux_1_2.** musl has no symbol versions. The program needs only its libc, and all of its about 135 functions are in musl 1.2.0.
- **macosx_15_0.** The program names macOS 15.0 as its oldest system.

After a change of the toolchain or its build machine, check the glibc version again: `readelf -V build/typ0-raw` lists it. The program loads the system's libcurl 4 when it needs the network. No tag can say that, so the pages of the packages do.

## Homebrew, Arch and Nix

The [formula](https://docs.brew.sh/Formula-Cookbook), the [PKGBUILD](https://man.archlinux.org/man/PKGBUILD.5.en) and the [Nix flake](https://nix.dev/concepts/flakes.html) download the release files and hold their SHA-256.

- `typ0.rb` goes into `Formula/` of the tap `galfrevn/homebrew-tap`. From then on, a workflow there writes the version and checksums of each new release into it. Copy the file again when its other lines change.
- `PKGBUILD` and `SRCINFO` are the AUR package `typ0-bin`. The second one is named `.SRCINFO` there.
- **NixOS requires extra setup.** The packed Linux executable starts a program that expects the glibc interpreter at its standard Linux path and loads libcurl dynamically. The flake preserves that executable unchanged. On a host where you manage the system configuration, the following [nix-ld module](https://github.com/NixOS/nixpkgs/blob/master/nixos/modules/programs/nix-ld.nix) settings supply both. Merge the library into any existing list. These settings affect the whole host.

```nix
programs.nix-ld.enable = true;
programs.nix-ld.libraries = [ pkgs.curl ];
```

After activating the configuration and opening a fresh login session, use `nix run "path:$out" -- --version` from the shell where you set `out`. Keep a lockfile with the recipe to pin nixpkgs.

Both [Debian archives](https://manpages.debian.org/bookworm/dpkg-dev/deb.5.en.html) depend on libcurl and libc6. Inspect one with `dpkg-deb --info` and install it with `apt install ./<filename>.deb`.

## Publish

[packages.yml](../../.github/workflows/packages.yml) builds the packages from the verified files of a release, tries them on macOS, Linux, Alpine and Windows, and publishes them with [trusted publishing](https://docs.npmjs.com/trusted-publishers), so no token is stored. `release.yml` starts it for each new tag, as a run of its own that cannot fail the release. Until the repository variable `PUBLISH_PACKAGES` exists, nothing starts and nothing is published. It is safe to run again: what a registry has already is left alone.

The owner prepares this once.

1. **GitHub.** Under Settings, Environments, create `npm` and `pypi`. In each, limit deployments to tags that match `v*`.
2. **npm, first version by hand.** A trusted publisher can only be added to a package that exists. Use an npm account with two-factor authentication, whose name and email npm shows to everybody. npm also publishes the path of an archive, so do this from a neutral folder. The main package comes last, because it needs the others.

   ```sh
   mkdir /tmp/npm-packages && cp "$out"/*.tgz /tmp/npm-packages && cd /tmp/npm-packages
   npm login
   for file in ./typ0-*-*.tgz ./typ0-"$version".tgz; do npm publish "$file" || break; done
   ```

3. **npm, trusted publishers.** Do this shortly before the next release: one that has not published within **two days** expires, and has to be deleted and made again. It needs npm 11.15 or later. At the first question for a second factor, choose to skip it for five minutes.

   ```sh
   for file in typ0-*.tgz; do
     npx npm@11 trust github "${file%-*.tgz}" --repo galfrevn/typ0 --file packages.yml --env npm --allow-publish --yes
     sleep 2
   done
   ```

   On npmjs.com the same is under each package, Settings, Trusted publishing, GitHub Actions: organization or user `galfrevn`, repository `typ0`, workflow filename `packages.yml`, environment name `npm`, and `npm publish` allowed. After the first automatic release, set Publishing access to "Require two-factor authentication and disallow tokens".
4. **PyPI.** The project does not need to exist. In the account's sidebar, open [Publishing](https://pypi.org/manage/account/publishing/) and add a pending publisher for GitHub: project name `typ0-cli`, owner `galfrevn`, repository name `typ0`, workflow name `packages.yml`, environment name `pypi`. This does not reserve the name.
5. **Switch it on.** Under Settings, Secrets and variables, Actions, Variables, create `PUBLISH_PACKAGES` with the value `npm pypi`, or only one of the two.

To publish the packages of a tag by hand, open the workflow, press "Run workflow" and choose the tag. Tags before v0.2.8 do not have it.

The AUR has no trusted publishing. Push the new `PKGBUILD` and `.SRCINFO` for each release with the SSH key of the AUR account.

## CI artifacts

A manual run of the CI workflow also builds these packages and a Dev Container Feature from the binaries of the same run. The files stay in the workflow artifacts for seven days. A manual build can differ from a tagged release, so use the recipes only when the matching hashes are published.

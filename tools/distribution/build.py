#!/usr/bin/env python3
"""Package trusted release assets offline. Never execute or unpack the inputs."""
import argparse
import base64
import gzip
import hashlib
import io
import json
from pathlib import Path
import re
import shutil
import tarfile
import tempfile
import zipfile

root = Path(__file__).resolve().parents[2]
source = (root / "src/main.blood").read_text()
name = re.search(r'^pub const NAME: str = "([a-z][a-z0-9]*)"$', source, re.M)[1]
version = re.search(r'^pub const VERSION: str = "(\d+\.\d+\.\d+)"$', source, re.M)[1]
site = f"https://{name}.sh"
repo = f"https://github.com/galfrevn/{name}"
url = f"{repo}/releases/download/v{version}/{name}-"
about = "Lightweight, open-source coding agent for your terminal"
keywords = ["ai", "agent", "coding-agent", "cli", "terminal", "tui", "llm"]
# PyPI takes 0 for o when it compares names, and refuses this one for its project "typo".
pypi = f"{name}-cli"
license_text = (root / "LICENSE").read_bytes()
notices = (root / "THIRD_PARTY.md").read_bytes()
# For each release file: os, cpu and libc for npm, the platform of the wheel, the names of Debian and Nix, and the computers it is for.
# README.md says how the versions of glibc and musl were found.
targets = {
    "macos-arm64": ("darwin", "arm64", None, "macosx_15_0_arm64", None, "aarch64-darwin", "macOS 15 or later on Apple silicon"),
    "linux-x86_64": ("linux", "x64", "glibc", "manylinux_2_34_x86_64", "amd64", "x86_64-linux", "Linux x64, glibc 2.34 or later"),
    "linux-arm64": ("linux", "arm64", "glibc", "manylinux_2_34_aarch64", "arm64", "aarch64-linux", "Linux ARM64, glibc 2.34 or later"),
    "musl-x86_64": ("linux", "x64", "musl", "musllinux_1_2_x86_64", None, None, "Alpine Linux x64 (preview)"),
    "musl-aarch64": ("linux", "arm64", "musl", "musllinux_1_2_aarch64", None, None, "Alpine Linux ARM64 (preview)"),
    "windows-x64.exe": ("win32", "x64", None, None, None, None, "Windows 10 or later, x64 (preview)"),
    "windows-arm64.exe": ("win32", "arm64", None, None, None, None, "Windows 10 or later, ARM64 (preview)"),
}


def fill(file, **more):
    words = dict(NAME=name, SITE=site, REPO=repo, ABOUT=about, PYPI=pypi, **more)
    text = (Path(__file__).parent / file).read_text()
    return re.sub("%([A-Z]+)%", lambda m: words[m[1]], text).encode()


def read_assets(folder):
    sums = (folder / "SHA256SUMS").read_text().splitlines()
    data, hashes = {}, {}
    for target in targets:
        asset = f"{name}-{target}"
        path = folder / asset
        if path.is_symlink() or not path.is_file() or not 0 < path.stat().st_size < 358_400:
            raise SystemExit(f"Expected a regular release asset of less than 350 KiB: {asset}")
        data[target] = path.read_bytes()
        hashes[target] = hashlib.sha256(data[target]).hexdigest()
        matched = [line.split()[0] for line in sums if line.split()[1:] == [asset]]
        if matched != [hashes[target]]:
            raise SystemExit(f"Expected exactly one matching checksum for {asset}")
    return data, hashes


def tar(files, executable=None):
    raw = io.BytesIO()
    with tarfile.open(fileobj=raw, mode="w", format=tarfile.USTAR_FORMAT) as archive:
        for path, payload in files.items():
            info = tarfile.TarInfo(path)
            info.mode = 0o755 if path == executable else 0o644
            info.size = len(payload)
            archive.addfile(info, io.BytesIO(payload))
    return gzip.compress(raw.getvalue(), mtime=0)


def npm(folder, package, description, files, executable, **fields):
    manifest = dict(name=package, version=version, description=description, keywords=keywords, homepage=site, bugs=f"{repo}/issues",
                    repository={"type": "git", "url": f"git+{repo}.git"}, license="Apache-2.0", **fields)
    files = {"package.json": json.dumps(manifest, indent=2).encode(), "LICENSE": license_text, "THIRD_PARTY.md": notices, **files}
    payload = tar({f"package/{path}": data for path, data in files.items()}, f"package/{executable}")
    (folder / f"{package}-{version}.tgz").write_bytes(payload)


def npm_packages(folder, data):
    """One package for each program, and the main one with the launcher, which has them as optional dependencies."""
    packages, rows = {}, []
    for target, (os_name, cpu, libc, _, _, _, computer) in targets.items():
        package = f"{name}-{os_name}-{cpu}" + ("-musl" if libc == "musl" else "")
        exe = f"bin/{name}" + (".exe" if os_name == "win32" else "")
        readme = f"# {package}\n\nThe program of [{name}](https://www.npmjs.com/package/{name}) for {computer}. Install that package:\n\n"
        readme += f"```sh\nnpm install -g {name}\n```\n"
        # Yarn would keep the program inside an archive, where it cannot run.
        fields = dict(os=[os_name], cpu=[cpu], **({"libc": [libc]} if libc else {}), preferUnplugged=True)
        npm(folder, package, f"{name} for {computer}", {"README.md": readme.encode(), exe: data[target]}, exe, **fields)
        packages[package] = version
        rows.append(f"| {computer} | `{package}` |")
    exe = f"bin/{name}.js"
    size = f"{round(len(data['macos-arm64']), -4) // 1000}"
    files = {"README.md": fill("npm.md", SIZE=size, TARGETS="\n".join(rows)), exe: fill("launcher.js")}
    npm(folder, name, about, files, exe, type="commonjs", bin={name: exe}, engines={"node": ">=18"}, optionalDependencies=packages)


def wheel(folder, binary, platform):
    dist, tag = f"{pypi.replace('-', '_')}-{version}", f"py3-none-{platform}"
    info, scripts = f"{dist}.dist-info", f"{dist}.data/scripts"
    # uvx and pipx run the command that is named like the package.
    alias = '#!/bin/sh\nexec "$(dirname "$0")/%s" "$@"\n' % name
    system = "MacOS" if platform.startswith("macosx") else "POSIX :: Linux"
    meta = f"""Metadata-Version: 2.4
Name: {pypi}
Version: {version}
Summary: {about}
Keywords: {",".join(keywords)}
License-Expression: Apache-2.0
License-File: LICENSE
License-File: THIRD_PARTY.md
Classifier: Development Status :: 4 - Beta
Classifier: Environment :: Console
Classifier: Intended Audience :: Developers
Classifier: Operating System :: {system}
Classifier: Topic :: Software Development
Requires-Python: >=3.8
Project-URL: Homepage, {site}
Project-URL: Documentation, {repo}/blob/main/GUIDE.md
Project-URL: Source, {repo}
Project-URL: Issues, {repo}/issues
Project-URL: Changelog, {repo}/releases
Description-Content-Type: text/markdown

""".encode() + fill("pypi.md", SIZE=f"{round(len(binary), -4) // 1000}")
    spec = f"Wheel-Version: 1.0\nGenerator: {name}\nRoot-Is-Purelib: false\nTag: {tag}\n"
    files = {f"{scripts}/{pypi}": alias.encode(), f"{scripts}/{name}": binary, f"{info}/METADATA": meta, f"{info}/WHEEL": spec.encode(),
             f"{info}/licenses/LICENSE": license_text, f"{info}/licenses/THIRD_PARTY.md": notices}
    record = []
    for path, payload in files.items():
        digest = base64.urlsafe_b64encode(hashlib.sha256(payload).digest()).decode().rstrip("=")
        record.append(f"{path},sha256={digest},{len(payload)}\n")
    files[f"{info}/RECORD"] = ("".join(record) + f"{info}/RECORD,,\n").encode()
    with zipfile.ZipFile(folder / f"{dist}-{tag}.whl", "w") as archive:
        for path, payload in files.items():
            entry = zipfile.ZipInfo(path)
            entry.create_system = 3
            entry.external_attr = (0o100755 if path.startswith(scripts) else 0o100644) << 16
            archive.writestr(entry, payload, compress_type=zipfile.ZIP_DEFLATED)


def deb(folder, binary, arch):
    control = f"""Package: {name}
Version: {version}-1
Architecture: {arch}
Maintainer: galfrevn <work@galfrevn.com>
Depends: libc6, libcurl4 | libcurl4t64
Homepage: {repo}
Description: Terminal coding agent
"""
    exe = f"./usr/bin/{name}"
    docs = f"./usr/share/doc/{name}"
    files = {exe: binary, f"{docs}/copyright": license_text, f"{docs}/THIRD_PARTY.md": notices}
    members = {"debian-binary": b"2.0\n", "control.tar.gz": tar({"./control": control.encode()}),
               "data.tar.gz": tar(files, exe)}
    with (folder / f"{name}_{version}-1_{arch}.deb").open("wb") as archive:
        archive.write(b"!<arch>\n")
        for key, payload in members.items():
            archive.write(f"{key:16}{0:<12}{0:<6}{0:<6}{100644:<8}{len(payload):<10}`\n".encode())
            archive.write(payload)
            if len(payload) % 2:
                archive.write(b"\n")


def recipes(folder, hashes):
    (folder / f"{name}.rb").write_text(f'''class {name.capitalize()} < Formula
  desc "{about}"
  homepage "{site}"
  url "{url}macos-arm64", using: :nounzip
  sha256 "{hashes['macos-arm64']}"
  license "Apache-2.0"

  on_macos do
    depends_on arch: :arm64
    depends_on macos: :sequoia
  end

  on_linux do
    on_arm do
      url "{url}linux-arm64", using: :nounzip
      sha256 "{hashes['linux-arm64']}"
    end
    on_intel do
      url "{url}linux-x86_64", using: :nounzip
      sha256 "{hashes['linux-x86_64']}"
    end
  end

  def install
    bin.install Dir["{name}-*"].fetch(0) => "{name}"
  end

  test do
    assert_equal "{name} #{{version}}", shell_output("#{{bin}}/{name} --version").strip
  end
end
''')
    raw = f"https://raw.githubusercontent.com/galfrevn/{name}/v{version}"
    own = {text: hashlib.sha256(data).hexdigest() for text, data in (("LICENSE", license_text), ("THIRD_PARTY.md", notices))}
    (folder / "PKGBUILD").write_text(f'''# Maintainer: galfrevn <work at galfrevn dot com>
pkgname={name}-bin
pkgver={version}
pkgrel=1
pkgdesc='{about}'
arch=('x86_64' 'aarch64')
url='{site}'
license=('Apache-2.0')
depends=('glibc' 'curl')
provides=("{name}=$pkgver")
conflicts=('{name}')
options=('!strip' '!debug')
_repo='galfrevn/{name}'
source=("{name}-$pkgver-LICENSE::https://raw.githubusercontent.com/$_repo/v$pkgver/LICENSE"
        "{name}-$pkgver-THIRD_PARTY.md::https://raw.githubusercontent.com/$_repo/v$pkgver/THIRD_PARTY.md")
source_x86_64=("{name}-$pkgver-x86_64::https://github.com/$_repo/releases/download/v$pkgver/{name}-linux-x86_64")
source_aarch64=("{name}-$pkgver-aarch64::https://github.com/$_repo/releases/download/v$pkgver/{name}-linux-arm64")
sha256sums=('{own["LICENSE"]}'
            '{own["THIRD_PARTY.md"]}')
sha256sums_x86_64=('{hashes["linux-x86_64"]}')
sha256sums_aarch64=('{hashes["linux-arm64"]}')

package() {{
    install -Dm755 "{name}-$pkgver-$CARCH" "$pkgdir/usr/bin/{name}"
    install -Dm644 "{name}-$pkgver-LICENSE" "$pkgdir/usr/share/licenses/$pkgname/LICENSE"
    install -Dm644 "{name}-$pkgver-THIRD_PARTY.md" "$pkgdir/usr/share/licenses/$pkgname/THIRD_PARTY.md"
}}
''')
    # What `makepkg --printsrcinfo` says about it.
    (folder / "SRCINFO").write_text(f'''pkgbase = {name}-bin
	pkgdesc = {about}
	pkgver = {version}
	pkgrel = 1
	url = {site}
	arch = x86_64
	arch = aarch64
	license = Apache-2.0
	depends = glibc
	depends = curl
	provides = {name}={version}
	conflicts = {name}
	options = !strip
	options = !debug
	source = {name}-{version}-LICENSE::{raw}/LICENSE
	source = {name}-{version}-THIRD_PARTY.md::{raw}/THIRD_PARTY.md
	sha256sums = {own["LICENSE"]}
	sha256sums = {own["THIRD_PARTY.md"]}
	source_x86_64 = {name}-{version}-x86_64::{url}linux-x86_64
	sha256sums_x86_64 = {hashes["linux-x86_64"]}
	source_aarch64 = {name}-{version}-aarch64::{url}linux-arm64
	sha256sums_aarch64 = {hashes["linux-arm64"]}

pkgname = {name}-bin
''')
    systems = "".join(f'    {tags[5]} = {{ url = "{url}{target}"; sha256 = "{hashes[target]}"; }};\n'
                      for target, tags in targets.items() if tags[5])
    (folder / "flake.nix").write_text(f'''{{
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  outputs = {{ self, nixpkgs }}:
    let sources = {{
{systems}    }};
    in {{ packages = builtins.mapAttrs (system: source:
      let pkgs = nixpkgs.legacyPackages.${{system}};
      in {{ default = pkgs.runCommand "{name}-{version}" {{
        src = pkgs.fetchurl source;
        meta.mainProgram = "{name}";
      }} ''
        install -Dm755 "$src" "$out/bin/{name}"
      '';
      }}) sources;
    }};
}}
''')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("assets", type=Path, help="trusted release directory including SHA256SUMS")
    data, hashes = read_assets(parser.parse_args().assets)
    out = root / "build/distribution" / version
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as work:
        folder = Path(work) / version
        folder.mkdir()
        npm_packages(folder, data)
        for target, (_, _, _, platform, arch, _, _) in targets.items():
            if platform:
                wheel(folder, data[target], platform)
            if arch:
                deb(folder, data[target], arch)
        recipes(folder, hashes)
        sums = "".join(f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.name}\n"
                       for p in sorted(folder.iterdir()))
        (folder / "SHA256SUMS").write_text(sums)
        # Nothing of an earlier run stays, because these files are published by patterns.
        shutil.rmtree(out, ignore_errors=True)
        folder.rename(out)
    print(out)


if __name__ == "__main__":
    main()

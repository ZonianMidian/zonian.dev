/* global siteData, sections, currentSection */

const HOME = '/home/zonian';
const HISTORY_LIMIT = 100;

function loadStored(key, fallback) {
	try {
		return JSON.parse(localStorage.getItem(key)) ?? fallback;
	} catch {
		return fallback;
	}
}

function store(key, value) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// Private windows can block storage: the terminal works without it
	}
}

let konamiActivated = loadStored('terminal_konami', false);
let currentDirectory = HOME;

const FILES = {
	'README.md': `# Zonian Portfolio

Built with vanilla HTML, CSS, and JavaScript.
No frameworks. No dependencies. Just code.

"Talk is cheap. Show me the code." - Linus Torvalds

## Stack
- HTML5
- CSS3
- JavaScript (ES6+)
- Pure vanilla

## Philosophy
Keep it simple. Make it work. Ship it.`,

	'.secrets': 'Permission denied',

	'.plan': `Current plans:
- Master the terminal
- Build cool projects
- Drink more coffee
- Push to production on Friday (what could go wrong?)
- Learn Rust (eventually)
- Read that book everyone recommends
- Actually use all those GitHub stars`,

	'konami.txt': `The Konami Code is a cheat code that appears in many games.

Input sequence: ↑ ↑ ↓ ↓ ← → ← → B A

First appeared in Gradius (1986)
Made famous by Contra (1988)

Try it in this terminal to unlock hidden commands...`,

	'.bashrc': `# ~/.bashrc: executed by bash for non-login shells

# If not running interactively, don't do anything
case $- in
    *i*) ;;
      *) return;;
esac

# Aliases
alias ls='ls --color=auto'
alias ll='ls -alF'
alias la='ls -A'
alias l='ls -CF'
alias ..='cd ..'
alias ...='cd ../..'

# Git aliases  
alias gs='git status'
alias ga='git add'
alias gc='git commit'
alias gp='git push'
alias gl='git log --oneline'

# Custom prompt
PS1='\\[\\033[01;32m\\]\\u@\\h\\[\\033[00m\\]:\\[\\033[01;34m\\]\\w\\[\\033[00m\\]\\$ '

# Don't put duplicate lines in history
HISTCONTROL=ignoredups:ignorespace

# Make less more friendly
export LESS='-R'

# The answer
export ANSWER=42`,

	'.ssh/id_ed25519': 'Permission denied',
	'.ssh/id_ed25519.pub':
		'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl zonian@spanix.team',
	'.ssh/config': `Host github.com
    HostName github.com
    User git
    IdentityFile ~/.ssh/id_ed25519

Host SpanixTeam
    HostName spanix.team
    User zonian
    Port 22
    IdentityFile ~/.ssh/id_ed25519`,
	'.ssh/known_hosts': 'github.com ssh-rsa AAAAB3NzaC1yc2EAAAABIwAAAQEAq2...',

	'/etc/passwd': `root:x:0:0:root:/root:/bin/bash
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin
bin:x:2:2:bin:/bin:/usr/sbin/nologin
sys:x:3:3:sys:/dev:/usr/sbin/nologin
sync:x:4:65534:sync:/bin:/bin/sync
zonian:x:1000:1000:Zonian:/home/zonian:/bin/bash
sshd:x:110:65534::/run/sshd:/usr/sbin/nologin
nobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin`,

	'/etc/os-release': `NAME="Spanix Linux"
VERSION="2026.01 (Zonian Edition)"
ID=spanix
ID_LIKE=arch
PRETTY_NAME="Spanix Linux 2026.01"
ANSI_COLOR="38;2;93;0;112"
HOME_URL="https://zonian.dev"
SUPPORT_URL="https://zonian.dev/#socials"
BUG_REPORT_URL="https://zonian.dev/#projects"
LOGO=spanix`,

	'/etc/hostname': 'SpanixTeam',

	'/etc/hosts': `127.0.0.1	localhost
127.0.1.1	SpanixTeam
::1		localhost ip6-localhost ip6-loopback
ff02::1		ip6-allnodes
ff02::2		ip6-allrouters`,

	'projects/portfolio/index.html': '<html>Portfolio</html>',
	'projects/webapp/app.js': 'console.log("WebApp");',
	'socials/links.json': '@ZonianMidian everywhere'
};

// Virtual file system: absolute path -> content, or null for directories
const FS = new Map([['/', null]]);

for (const dir of ['/etc', '/home', HOME, '/tmp', '/usr', '/var']) FS.set(dir, null);

for (const [name, content] of Object.entries(FILES)) {
	const path = name.startsWith('/') ? name : `${HOME}/${name}`;
	const parts = path.split('/').slice(1, -1);
	parts.forEach((_, i) => FS.set(`/${parts.slice(0, i + 1).join('/')}`, null));
	FS.set(path, content);
}

const isDirectory = (path) => FS.get(path) === null;

function resolvePath(path = '~') {
	const full = path.replace(/^~(?=\/|$)/, HOME);
	const parts = [];
	for (const part of (full.startsWith('/') ? full : `${currentDirectory}/${full}`).split('/')) {
		if (part === '..') parts.pop();
		else if (part && part !== '.') parts.push(part);
	}
	return `/${parts.join('/')}`;
}

function listDirectory(path) {
	const prefix = path === '/' ? '/' : `${path}/`;
	return [...FS.keys()]
		.filter((key) => key !== '/' && key.startsWith(prefix))
		.map((key) => key.slice(prefix.length))
		.filter((name) => name && !name.includes('/'))
		.sort((a, b) => a.replace('.', '').localeCompare(b.replace('.', '')))
		.map((name) => ({ name, path: prefix + name, isDir: isDirectory(prefix + name) }));
}

function readFile(command, file) {
	const path = resolvePath(file);
	if (!FS.has(path)) return { error: `${command}: ${file}: No such file or directory` };
	if (isDirectory(path)) return { error: `${command}: ${file}: Is a directory` };
	if (FS.get(path) === 'Permission denied') {
		return { error: `${command}: ${file}: Permission denied` };
	}
	return { content: FS.get(path) };
}

// Everything here is a prop: nothing can be written
function readOnly(command) {
	return (...args) => {
		const target = args.filter((arg) => !arg.startsWith('-')).pop();
		return target
			? `${command}: cannot touch '${target}': Read-only file system (nice try)`
			: `${command}: missing operand\nTry '${command} --help' for more information.`;
	};
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const firstArgument = (args) => args.find((arg) => !arg.startsWith('-'));

const GIT_USAGE = `usage: git [--version] [--help] [-C <path>] [-c <name>=<value>]
           [--exec-path[=<path>]] [--html-path] [--man-path] [--info-path]
           [-p | --paginate | -P | --no-pager] [--no-replace-objects] [--bare]
           [--git-dir=<path>] [--work-tree=<path>] [--namespace=<name>]
           <command> [<args>]

These are common Git commands used in various situations:

start a working area
   clone      Clone a repository
   init       Create an empty Git repository

work on the current change
   add        Add file contents to the index
   mv         Move or rename a file
   restore    Restore working tree files
   rm         Remove files from the working tree

examine the history and state
   log        Show commit logs
   status     Show the working tree status

grow, mark and tweak your common history
   branch     List, create, or delete branches
   commit     Record changes to the repository
   merge      Join two or more development histories
   tag        Create, list, delete or verify a tag

collaborate
   fetch      Download objects and refs from another repository
   pull       Fetch from and integrate with another repository
   push       Update remote refs along with associated objects`;

const COMMANDS = {
	// Help
	help: () => `Available commands:
  help           Show this message
  ls             List directory contents
  cat            Read files
  cd             Change directory
  pwd            Print working directory
  whoami         Print current user
  clear/cls      Clear terminal
  history        Show command history

This Site:
  np             What Zonian is listening to or playing
  projects       List the projects
  socials        List the social networks
  open           Open a project or social

Fun:
  cowsay, fortune, frog, futuro, 8ball, flip, matrix, sl
  Pipes work too: fortune | cowsay | lolcat

Development Tools:
  git            Version control
  npm/pnpm       Node package managers
  node           Node.js runtime
  python         Python interpreter
  go             Go compiler
  rust/cargo     Rust toolchain
  docker         Container platform
  kubectl        Kubernetes control
  
Package Management:
  apt/apt-get    Debian/Ubuntu packages
  pacman         Arch Linux packages
  nix/nix-env    NixOS packages
  dnf/yum        Fedora/RHEL packages
  
System Management:
  systemctl      Service control
  journalctl     System logs
  service        Init services
  
Network:
  ip             Network configuration
  ifconfig       Network interfaces
  netstat        Network statistics
  ping           Network diagnostics
  ssh            Secure shell
  curl/wget      Download tools
  
Security & Firewall:
  ufw            Uncomplicated Firewall
  iptables       Firewall rules
  firewall-cmd   Firewalld management
  
File Operations:
  rm             Remove files
  cp             Copy files
  mv             Move files
  chmod          Change permissions
  chown          Change owner

Tab completes, ↑ ↓ browse the history, Esc closes.

${konamiActivated ? "Type 'easteregg' for hidden commands" : 'There might be more... try the Konami Code'}`,

	// This site
	projects: () => {
		document.getElementById('projects').scrollIntoView();
		return `${siteData.projects
			.map(({ title, description }) => `${title.padEnd(15)} ${description}`)
			.join('\n')}

Type 'open <name>' to visit one.`;
	},

	socials: () => {
		document.getElementById('socials').scrollIntoView();
		return `${siteData.socials.map(({ name, url }) => `${name.padEnd(16)} ${url}`).join('\n')}

Type 'open <name>' to visit one.`;
	},

	open: (...args) => {
		const normalize = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, '');
		const name = normalize(args.join(''));
		if (!name)
			return `usage: open <project or social>, like 'open ${siteData.projects[0]?.title ?? 'github'}'`;

		const places = [
			...siteData.projects.map(({ title, links }) => [title, links[0].url]),
			...siteData.socials.map((social) => [social.name, social.url])
		];
		const place =
			places.find(([title]) => normalize(title) === name) ??
			places.find(([title]) => normalize(title).startsWith(name));
		if (!place) return `open: ${args.join(' ')}: not found. Try 'projects' or 'socials'`;

		window.open(`https://${place[1]}`, '_blank', 'noopener');
		return `Opening ${place[0]}...`;
	},
	'xdg-open': (...args) => COMMANDS.open(...args),

	np: () => {
		const slides = window.getPresence?.();
		if (!slides) return 'No signal from Discord right now.';
		return slides
			.map(({ label, title, text }) => `${label}\n  ${title}${text ? `\n  ${text}` : ''}`)
			.join('\n\n');
	},
	nowplaying: () => COMMANDS.np(),

	// APT (Debian/Ubuntu)
	apt: () => `apt 2.4.11 (amd64)
Usage: apt [options] command

apt is a commandline package manager and provides commands for
searching and managing as well as querying information about packages.
It provides the same functionality as the specialized APT tools,
like apt-get and apt-cache, but enables options more suitable for
interactive use by default.

Most used commands:
  list - list packages based on package names
  search - search in package descriptions
  show - show package details
  install - install packages
  reinstall - reinstall packages
  remove - remove packages
  autoremove - Remove automatically all unused packages
  update - update list of available packages
  upgrade - upgrade the system by installing/upgrading packages
  full-upgrade - upgrade the system by removing/installing/upgrading packages
  edit-sources - edit the source information file
  satisfy - satisfy dependency strings

See apt(8) for more information about the available commands.`,

	'apt update': () => `Hit:1 http://archive.ubuntu.com/ubuntu jammy InRelease
Get:2 http://archive.ubuntu.com/ubuntu jammy-updates InRelease [119 kB]
Get:3 http://security.ubuntu.com/ubuntu jammy-security InRelease [110 kB]
Get:4 http://archive.ubuntu.com/ubuntu jammy-backports InRelease [109 kB]
Fetched 338 kB in 2s (169 kB/s)
Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
All packages are up to date.`,

	'apt upgrade': () => `Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
Calculating upgrade... Done
The following packages will be upgraded:
  git vim curl wget
4 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.
Need to get 12.4 MB of archives.
After this operation, 42 kB of additional disk space will be used.
Do you want to continue? [Y/n]`,

	'apt list': () => `Listing... Done
git/jammy-updates 1:2.34.1-1ubuntu1.10 amd64
vim/jammy-updates 2:8.2.3995-1ubuntu2.15 amd64
curl/jammy-security 7.81.0-1ubuntu1.15 amd64
wget/jammy-updates 1.21.2-2ubuntu1.1 amd64`,

	'apt search': (query) => {
		if (!query) return 'apt search needs at least one search term';
		return `Sorting... Done
Full Text Search... Done
git/jammy-updates 1:2.34.1-1ubuntu1.10 amd64
  fast, scalable, distributed revision control system

git-core/jammy 1:2.34.1-1ubuntu1 all
  fast, scalable, distributed revision control system (obsolete)`;
	},

	'apt install': (pkg) => {
		if (!pkg) return "E: Command line option 'i' [from -install] is not understood";
		return `Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
E: Unable to locate package ${pkg}
Note: This is a simulated terminal - packages cannot actually be installed.`;
	},

	'apt remove': (pkg) => {
		if (!pkg) return 'E: No packages found';
		return `Reading package lists... Done
Building dependency tree... Done
The following packages will be REMOVED:
  ${pkg}
0 upgraded, 0 newly installed, 1 to remove and 0 not upgraded.
After this operation, 0 B of disk space will be freed.
Do you want to continue? [Y/n]`;
	},

	'apt autoremove': () => `Reading package lists... Done
Building dependency tree... Done
Reading state information... Done
0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.`,

	'apt show': (pkg) => {
		if (!pkg) return 'E: No packages found';
		return `Package: ${pkg}
Version: 1.0.0-1
Priority: optional
Section: universe/web
Maintainer: Zonian <zonian@spanix.team>
Installed-Size: 1337 kB
Download-Size: 420 kB
APT-Sources: http://archive.ubuntu.com/ubuntu jammy/universe amd64 Packages
Description: Simulated package
 This is a simulated terminal package.`;
	},

	'apt-get': () => `apt 2.4.11 (amd64)
Usage: apt-get [options] command
       apt-get [options] install|remove pkg1 [pkg2 ...]
       apt-get [options] source pkg1 [pkg2 ...]

apt-get is a command line interface for retrieval of packages
and information about them from authenticated sources and
for installation, upgrade and removal of packages together
with their dependencies.

Most used commands:
  update - Retrieve new lists of packages
  upgrade - Perform an upgrade
  install - Install new packages (pkg is libc6 not libc6.deb)
  remove - Remove packages
  purge - Remove packages and config files
  autoremove - Remove automatically all unused packages
  dist-upgrade - Distribution upgrade, see apt-get(8)
  dselect-upgrade - Follow dselect selections
  build-dep - Configure build-dependencies for source packages
  clean - Erase downloaded archive files
  autoclean - Erase old downloaded archive files
  check - Verify that there are no broken dependencies
  source - Download source archives
  download - Download the binary package into the current directory
  changelog - Download and display the changelog for the given package`,

	'apt-get update': () => COMMANDS['apt update'](),
	'apt-get upgrade': () => COMMANDS['apt upgrade'](),
	'apt-get install': (pkg) => COMMANDS['apt install'](pkg),

	// Pacman (Arch Linux)
	pacman: () => `usage:  pacman <operation> [...]
operations:
    pacman {-h --help}
    pacman {-V --version}
    pacman {-D --database} <options> <package(s)>
    pacman {-F --files}    [options] [file(s)]
    pacman {-Q --query}    [options] [package(s)]
    pacman {-R --remove}   [options] <package(s)>
    pacman {-S --sync}     [options] [package(s)]
    pacman {-T --deptest}  [options] [package(s)]
    pacman {-U --upgrade}  [options] <file(s)>

use 'pacman {-h --help}' with an operation for available options`,

	'pacman -h': () => COMMANDS.pacman(),

	'pacman -Syu': () => `:: Synchronizing package databases...
 core is up to date
 extra is up to date
 community is up to date
 multilib is up to date
:: Starting full system upgrade...
resolving dependencies...
looking for conflicting packages...

Packages (4) git-2.40.1-1  vim-9.0.1000-1  curl-8.0.1-1  wget-1.21.3-1

Total Download Size:   42.00 MiB
Total Installed Size:  137.00 MiB
Net Upgrade Size:      0.42 MiB

:: Proceed with installation? [Y/n]`,

	'pacman -Syyu': () => COMMANDS['pacman -Syu'](),

	'pacman -S': (pkg) => {
		if (!pkg) return 'error: no targets specified (use -h for help)';
		return `resolving dependencies...
looking for conflicting packages...

Packages (1) ${pkg}-1.0.0-1

Total Download Size:   13.37 MiB
Total Installed Size:  42.00 MiB

:: Proceed with installation? [Y/n]`;
	},

	'pacman -Ss': (query) => {
		if (!query) return 'error: no targets specified (use -h for help)';
		return `extra/git 2.40.1-1 [installed]
    the fast distributed version control system
extra/github-cli 2.30.0-1
    The GitHub CLI`;
	},

	'pacman -R': (pkg) => {
		if (!pkg) return 'error: no targets specified (use -h for help)';
		return `checking dependencies...

Packages (1) ${pkg}-1.0.0-1

Total Removed Size:  13.37 MiB

:: Do you want to remove these packages? [Y/n]`;
	},

	'pacman -Rs': (pkg) => COMMANDS['pacman -R'](pkg),

	'pacman -Q': () => `git 2.40.1-1
vim 9.0.1000-1
curl 8.0.1-1
wget 1.21.3-1
htop 3.2.2-1
neofetch 7.1.0-4`,

	'pacman -Qi': (pkg) => {
		if (!pkg) return 'error: no targets specified (use -h for help)';
		return `Name            : ${pkg}
Version         : 1.0.0-1
Description     : Simulated package
Architecture    : x86_64
URL             : https://zonian.dev
Licenses        : MIT
Groups          : None
Provides        : None
Depends On      : glibc
Optional Deps   : None
Required By     : None
Optional For    : None
Conflicts With  : None
Replaces        : None
Installed Size  : 13.37 MiB
Packager        : Zonian <zonian@spanix.team>
Build Date      : Sun 18 Jan 2026 13:37:00 UTC
Install Date    : Sun 18 Jan 2026 13:37:00 UTC
Install Reason  : Explicitly installed
Install Script  : No
Validated By    : Signature`;
	},

	'pacman -Qe': () => `git 2.40.1-1
vim 9.0.1000-1
htop 3.2.2-1`,

	'pacman -Sc': () => `
Packages to keep:
  All locally installed packages

Cache directory: /var/cache/pacman/pkg/
:: Do you want to remove all other packages from cache? [Y/n]`,

	// Nix/NixOS
	nix: () => `Usage: nix [OPTIONS] COMMAND

Available commands:
    build           Build a derivation or fetch a store path
    develop         Run a bash shell that provides the build environment
    flake           Manage Nix flakes
    help            Show help for a command
    profile         Manage Nix profiles
    repl            Start an interactive environment for evaluating Nix
    run             Run a Nix application
    search          Search for packages
    shell           Run a shell in which the specified packages are available

For more information, run 'nix help <COMMAND>'.`,

	'nix --version': () => `nix (Nix) 2.13.3`,

	'nix-env': () => `Usage: nix-env [OPTIONS...] [ARGUMENTS...]

Operations:
  --install / -i        install packages
  --upgrade / -u        upgrade packages
  --uninstall / -e      uninstall packages
  --query / -q          query installed packages
  --list-generations    list profile generations

Options:
  --profile / -p PATH   use specified profile
  --file / -f FILE      evaluate FILE
  --attr / -A ATTR      select derivation by attribute`,

	'nix-env -q': () => `nix-2.13.3
git-2.40.1
vim-9.0.1000
htop-3.2.2
neofetch-7.1.0
curl-8.0.1
wget-1.21.3`,

	'nix-env -qa': () => `firefox-120.0
chromium-119.0.6045.199
vscode-1.85.0
git-2.40.1
vim-9.0.1000
emacs-29.1
docker-24.0.7
kubernetes-1.28.4`,

	'nix-env -i': (pkg) => {
		if (!pkg) return 'error: no package specified';
		return `installing '${pkg}'
these derivations will be built:
  /nix/store/hash-${pkg}.drv
building '/nix/store/hash-${pkg}.drv'...
created 42 symlinks in user environment`;
	},

	'nix-env -e': (pkg) => {
		if (!pkg) return 'error: no package specified';
		return `uninstalling '${pkg}'`;
	},

	'nix-shell': () => `these 42 derivations will be built:
  /nix/store/hash-bash-5.2.drv
  /nix/store/hash-coreutils-9.1.drv
building '/nix/store/hash-bash-5.2.drv'...
building '/nix/store/hash-coreutils-9.1.drv'...

[nix-shell:~/zonian]$`,

	'nix-collect-garbage': () => `finding garbage collector roots...
deleting garbage...
deleting '/nix/store/trash-hash1'
deleting '/nix/store/trash-hash2'
deleting '/nix/store/trash-hash3'
1337 store paths deleted, 4.20 GiB freed`,

	'nix-store': () => `Usage: nix-store [OPTIONS...] [ARGUMENTS...]

Operations:
  --realise / -r        realise specified store paths
  --add                 add paths to Nix store
  --delete              delete store paths
  --query / -q          query information
  --gc                  run garbage collector`,

	// DNF/YUM (Fedora/RHEL)
	dnf: () => `usage: dnf [options] COMMAND

List of Main Commands:

alias                     List or create command aliases
autoremove                remove all unneeded packages
check                     check for problems in the packagedb
check-update              check for available package upgrades
clean                     remove cached data
deplist                   List package's dependencies
distro-sync               synchronize installed packages to versions
downgrade                 Downgrade a package
group                     display, or use, the groups information
help                      display a helpful usage message
history                   display, or use, the transaction history
info                      display details about a package or group
install                   install a package or packages
list                      list a package or groups of packages
makecache                 generate the metadata cache
mark                      mark or unmark installed packages
module                    Interact with Modules
provides                  find what package provides the given value
reinstall                 reinstall a package
remove                    remove a package or packages
repolist                  display the configured software repositories
repoquery                 search for packages matching keyword
repository-packages       run commands on top of all packages in given repository
search                    search package details for the given string
shell                     run an interactive DNF shell
swap                      run an interactive DNF mod for remove and install one spec
updateinfo                display advisories about packages
upgrade                   upgrade a package or packages
upgrade-minimal           upgrade, but only 'newest' package match`,

	'dnf update': () => `Fedora 39 - x86_64                              42 MB/s |  83 MB     00:01
Fedora 39 - x86_64 - Updates                    21 MB/s |  28 MB     00:01
Last metadata expiration check: 0:00:01 ago on Sun 18 Jan 2026.
Dependencies resolved.
Nothing to do.
Complete!`,

	'dnf upgrade': () => COMMANDS['dnf update'](),

	'dnf install': (pkg) => {
		if (!pkg) return 'Error: No packages marked for install.';
		return `Last metadata expiration check: 0:00:42 ago.
Dependencies resolved.
================================================================================
 Package         Arch           Version              Repository          Size
================================================================================
Installing:
 ${pkg}          x86_64         1.0.0-1.fc39         fedora             1.3 M

Transaction Summary
================================================================================
Install  1 Package

Total download size: 1.3 M
Installed size: 4.2 M
Is this ok [y/N]:`;
	},

	'dnf remove': (pkg) => {
		if (!pkg) return 'Error: No packages marked for removal.';
		return `Dependencies resolved.
================================================================================
 Package         Arch           Version              Repository          Size
================================================================================
Removing:
 ${pkg}          x86_64         1.0.0-1.fc39         @fedora            4.2 M

Transaction Summary
================================================================================
Remove  1 Package

Freed space: 4.2 M
Is this ok [y/N]:`;
	},

	'dnf search': (query) => {
		if (!query) return 'Error: No search term specified.';
		return `Last metadata expiration check: 0:13:37 ago.
====================== Name Exactly Matched: ${query} ======================
${query}.x86_64 : Simulated package
====================== Name Matched: ${query} ==============================
${query}-devel.x86_64 : Development files for ${query}`;
	},

	'dnf list': () => `Installed Packages
git.x86_64                    2.40.1-1.fc39              @updates
vim-enhanced.x86_64           9.0.1000-1.fc39            @fedora
curl.x86_64                   8.0.1-1.fc39               @updates`,

	'dnf list installed': () => COMMANDS['dnf list'](),

	yum: () =>
		`Yum command has been deprecated, redirecting to '/usr/bin/dnf'.
See 'man dnf' and 'man yum2dnf' for more information.

` + COMMANDS.dnf(),

	'yum update': () => COMMANDS['dnf update'](),
	'yum install': (pkg) => COMMANDS['dnf install'](pkg),

	// Systemctl
	systemctl: () => `Usage: systemctl [OPTIONS...] COMMAND ...

Query or send control commands to the system manager.

Unit Commands:
  list-units [PATTERN...]             List units currently in memory
  list-sockets [PATTERN...]           List socket units currently in memory
  list-timers [PATTERN...]            List timer units currently in memory
  start UNIT...                       Start (activate) one or more units
  stop UNIT...                        Stop (deactivate) one or more units
  reload UNIT...                      Reload one or more units
  restart UNIT...                     Start or restart one or more units
  try-restart UNIT...                 Restart one or more units if active
  reload-or-restart UNIT...           Reload one or more units if possible
  enable UNIT...                      Enable one or more unit files
  disable UNIT...                     Disable one or more unit files
  status [PATTERN...|PID...]          Show runtime status of units
  is-active PATTERN...                Check whether units are active
  is-failed PATTERN...                Check whether units are failed
  is-enabled PATTERN...               Check whether unit files are enabled

System Commands:
  reboot                              Shut down and reboot the system
  poweroff                            Shut down and power-off the system
  suspend                             Suspend the system
  hibernate                           Hibernate the system`,

	'systemctl status': () => `● SpanixTeam
    State: running
     Jobs: 0 queued
   Failed: 0 units
    Since: Mon 2025-12-09 00:00:00 UTC; 42 days ago
   CGroup: /
           ├─user.slice
           │ └─user-1000.slice
           │   ├─session-1.scope
           │   └─user@1000.service
           ├─system.slice
           │ ├─nginx.service
           │ ├─sshd.service
           │ └─docker.service`,

	'systemctl status nginx': () => `● nginx.service - A high performance web server
     Loaded: loaded (/lib/systemd/system/nginx.service; enabled; preset: enabled)
     Active: active (running) since Mon 2025-12-09 00:00:00 UTC; 42 days ago
       Docs: man:nginx(8)
   Main PID: 1338 (nginx)
      Tasks: 5 (limit: 4915)
     Memory: 12.4M
        CPU: 1min 33.7s
     CGroup: /system.slice/nginx.service
             ├─1338 "nginx: master process /usr/sbin/nginx -g daemon on; master_process on;"
             └─1339 "nginx: worker process"

Jan 18 13:37:00 SpanixTeam systemd[1]: Starting nginx.service...
Jan 18 13:37:00 SpanixTeam systemd[1]: Started nginx.service.`,

	'systemctl start': (service) => {
		if (!service) return 'Usage: systemctl start UNIT...';
		return `==== AUTHENTICATING FOR org.freedesktop.systemd1.manage-units ===
Authentication is required to start '${service}'.
Authenticating as: zonian
polkit-agent-helper-1: pam_authenticate failed: Authentication failure
Failed to start ${service}: Access denied`;
	},

	'systemctl stop': (service) => {
		if (!service) return 'Usage: systemctl stop UNIT...';
		return `==== AUTHENTICATING FOR org.freedesktop.systemd1.manage-units ===
Authentication is required to stop '${service}'.
Failed to stop ${service}: Access denied`;
	},

	'systemctl restart': (service) => {
		if (!service) return 'Usage: systemctl restart UNIT...';
		return COMMANDS['systemctl start'](service);
	},

	'systemctl enable': (service) => {
		if (!service) return 'Usage: systemctl enable UNIT...';
		return `==== AUTHENTICATING FOR org.freedesktop.systemd1.manage-unit-files ===
Authentication is required to manage system service or unit files.
Failed to enable ${service}: Access denied`;
	},

	'systemctl disable': (service) => COMMANDS['systemctl enable'](service),

	'systemctl list-units': () => `UNIT                          LOAD   ACTIVE SUB       DESCRIPTION
-.mount                       loaded active mounted   Root Mount
boot-efi.mount                loaded active mounted   /boot/efi
dev-hugepages.mount           loaded active mounted   Huge Pages File System
dev-mqueue.mount              loaded active mounted   POSIX Message Queue File System
nginx.service                 loaded active running   A high performance web server
sshd.service                  loaded active running   OpenSSH server daemon
docker.service                loaded active running   Docker Application Container
systemd-journald.service      loaded active running   Journal Service

LOAD   = Reflects whether the unit definition was properly loaded.
ACTIVE = The high-level unit activation state, i.e. generalization of SUB.
SUB    = The low-level unit activation state, values depend on unit type.
8 loaded units listed.`,

	'systemctl is-active': (service) => {
		if (!service) return 'Usage: systemctl is-active UNIT...';
		return Math.random() > 0.5 ? 'active' : 'inactive';
	},

	'systemctl is-enabled': (service) => {
		if (!service) return 'Usage: systemctl is-enabled UNIT...';
		return Math.random() > 0.5 ? 'enabled' : 'disabled';
	},

	// Service
	service: () =>
		`Usage: service < option > | --status-all | [ service_name [ command | --full-restart ] ]`,

	'service --status-all': () => ` [ + ]  nginx
 [ + ]  ssh
 [ + ]  docker
 [ - ]  apache2
 [ ? ]  cron`,

	'service nginx status': () => COMMANDS['systemctl status nginx'](),
	'service nginx start': () => COMMANDS['systemctl start']('nginx'),
	'service nginx stop': () => COMMANDS['systemctl stop']('nginx'),
	'service nginx restart': () => COMMANDS['systemctl restart']('nginx'),

	// Journalctl
	journalctl: () => `Usage: journalctl [OPTIONS...] [MATCHES...]

Query the journal.

Options:
  -n, --lines[=INTEGER]        Number of journal entries to show
  -f, --follow                 Follow the journal
  -e, --pager-end              Immediately jump to the end in the pager
  -u, --unit=UNIT              Show logs from the specified unit
  -p, --priority=RANGE         Show entries with the specified priority
  -k, --dmesg                  Show kernel message log (same as -b)
  -b, --boot[=ID]              Show messages from a specific boot
      --list-boots             Show terse information about recorded boots
  -S, --since=DATE             Show entries not older than the specified date
  -U, --until=DATE             Show entries not newer than the specified date`,

	'journalctl -n 10':
		() => `-- Logs begin at Mon 2025-12-09 00:00:00 UTC, end at Sun 2026-01-18 13:37:00 UTC. --
Jan 18 13:30:00 SpanixTeam systemd[1]: Started Session 1 of user zonian.
Jan 18 13:31:00 SpanixTeam kernel: [42424.242424] NVRM: GPU at PCI:0000:01:00: GPU-deadbeef
Jan 18 13:32:00 SpanixTeam NetworkManager[666]: <info>  [1705584720.0000] device (eth0): state change
Jan 18 13:33:00 SpanixTeam systemd[1]: nginx.service: Succeeded.
Jan 18 13:34:00 SpanixTeam kernel: [42424.424242] zonian: All systems operational
Jan 18 13:35:00 SpanixTeam sshd[4242]: Accepted publickey for zonian from 192.168.1.100
Jan 18 13:36:00 SpanixTeam systemd[1]: Started user@1000.service - User Manager for UID 1000.
Jan 18 13:37:00 SpanixTeam kernel: [42425.000000] Coffee level: optimal
Jan 18 13:37:00 SpanixTeam dockerd[3141]: Container started: portfolio-web
Jan 18 13:37:00 SpanixTeam systemd[1]: Reached target Multi-User System.`,

	'journalctl -n 5': () => `-- Logs begin at Mon 2025-12-09 00:00:00 UTC --
Jan 18 13:37:00 SpanixTeam systemd[1]: Started Session 1
Jan 18 13:37:01 SpanixTeam kernel: All systems operational
Jan 18 13:37:02 SpanixTeam nginx[1338]: Server started on port 80
Jan 18 13:37:03 SpanixTeam sshd[4242]: Accepted publickey for zonian
Jan 18 13:37:04 SpanixTeam dockerd[3141]: Container health: OK`,

	'journalctl -f': () => `-- Logs begin at Mon 2025-12-09 00:00:00 UTC. --
Following journal... (Press Ctrl+C to stop)
Jan 18 13:37:00 SpanixTeam systemd[1]: Started session.
Jan 18 13:37:05 SpanixTeam kernel: System running normally.`,

	'journalctl -u nginx':
		() => `-- Logs begin at Mon 2025-12-09 00:00:00 UTC, end at Sun 2026-01-18 13:37:00 UTC. --
Jan 18 13:37:00 SpanixTeam systemd[1]: Starting nginx.service...
Jan 18 13:37:00 SpanixTeam nginx[1338]: nginx: configuration file /etc/nginx/nginx.conf test is successful
Jan 18 13:37:00 SpanixTeam systemd[1]: Started nginx.service.
Jan 18 13:37:05 SpanixTeam nginx[1338]: 192.168.1.100 - - [18/Jan/2026:13:37:05 +0000] "GET / HTTP/1.1" 200`,

	'journalctl -p err':
		() => `-- Logs begin at Mon 2025-12-09 00:00:00 UTC, end at Sun 2026-01-18 13:37:00 UTC. --
Jan 15 10:23:45 SpanixTeam systemd[1]: Failed to start some-service.service.
Jan 16 14:56:12 SpanixTeam kernel: [1234567.890123] Out of memory: Kill process 9876`,

	'journalctl --since today': () => COMMANDS['journalctl -n 10'](),
	'journalctl --since "1 hour ago"': () => COMMANDS['journalctl -n 10'](),

	// IP commands
	ip: () => `Usage: ip [ OPTIONS ] OBJECT { COMMAND | help }
       ip [ -force ] -batch filename
where  OBJECT := { link | address | addrlabel | route | rule | neigh | ntable |
                   tunnel | tuntap | maddress | mroute | mrule | monitor | xfrm |
                   netns | l2tp | fou | macsec | tcp_metrics | token | netconf | ila |
                   vrf | sr | nexthop | mptcp }
       OPTIONS := { -V[ersion] | -s[tatistics] | -d[etails] | -r[esolve] |
                    -h[uman-readable] | -iec | -j[son] | -p[retty] |
                    -f[amily] { inet | inet6 | mpls | bridge | link } |
                    -4 | -6 | -I | -D | -M | -B | -0 |
                    -l[oops] { maximum-addr-flush-attempts } | -br[ief] |
                    -o[neline] | -t[imestamp] | -ts[hort] | -b[atch] [filename] |
                    -rc[vbuf] [size] | -n[etns] name | -N[umeric] | -a[ll] |
                    -c[olor]}`,

	'ip addr':
		() => `1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
       valid_lft forever preferred_lft forever
    inet6 ::1/128 scope host
       valid_lft forever preferred_lft forever
2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP group default qlen 1000
    link/ether 42:01:0a:84:00:02 brd ff:ff:ff:ff:ff:ff
    inet 10.132.0.2/32 scope global dynamic eth0
       valid_lft 86396sec preferred_lft 86396sec
    inet6 fe80::4001:aff:fe84:2/64 scope link
       valid_lft forever preferred_lft forever`,

	'ip address': () => COMMANDS['ip addr'](),
	'ip a': () => COMMANDS['ip addr'](),

	'ip link':
		() => `1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN mode DEFAULT group default qlen 1000
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP mode DEFAULT group default qlen 1000
    link/ether 42:01:0a:84:00:02 brd ff:ff:ff:ff:ff:ff`,

	'ip route': () => `default via 10.132.0.1 dev eth0 proto dhcp src 10.132.0.2 metric 100
10.132.0.1 dev eth0 proto dhcp scope link src 10.132.0.2 metric 100`,

	'ip r': () => COMMANDS['ip route'](),

	'ip neigh': () => `10.132.0.1 dev eth0 lladdr fe:ed:ca:fe:be:ef REACHABLE
10.132.0.3 dev eth0 lladdr de:ad:be:ef:ca:fe STALE`,

	// Ifconfig
	ifconfig: () => `eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500
        inet 10.132.0.2  netmask 255.255.255.255  broadcast 0.0.0.0
        inet6 fe80::4001:aff:fe84:2  prefixlen 64  scopeid 0x20<link>
        ether 42:01:0a:84:00:02  txqueuelen 1000  (Ethernet)
        RX packets 1337420  bytes 133742000 (127.5 MiB)
        RX errors 0  dropped 0  overruns 0  frame 0
        TX packets 420133  bytes 42013370 (40.0 MiB)
        TX errors 0  dropped 0 overruns 0  carrier 0  collisions 0

lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536
        inet 127.0.0.1  netmask 255.0.0.0
        inet6 ::1  prefixlen 128  scopeid 0x10<host>
        loop  txqueuelen 1000  (Local Loopback)
        RX packets 42  bytes 4200 (4.1 KiB)
        RX errors 0  dropped 0  overruns 0  frame 0
        TX packets 42  bytes 4200 (4.1 KiB)
        TX errors 0  dropped 0 overruns 0  carrier 0  collisions 0`,

	// Netstat
	netstat: () => `Active Internet connections (w/o servers)
Proto Recv-Q Send-Q Local Address           Foreign Address         State
tcp        0      0 10.132.0.2:22           192.168.1.100:54321     ESTABLISHED
tcp        0      0 10.132.0.2:80           192.168.1.101:12345     TIME_WAIT
tcp6       0      0 :::80                   :::*                    LISTEN
tcp6       0      0 :::22                   :::*                    LISTEN`,

	'netstat -tulpn': () => `Active Internet connections (only servers)
Proto Recv-Q Send-Q Local Address           Foreign Address         State       PID/Program name
tcp        0      0 0.0.0.0:22              0.0.0.0:*               LISTEN      4242/sshd
tcp        0      0 0.0.0.0:80              0.0.0.0:*               LISTEN      1338/nginx
tcp6       0      0 :::22                   :::*                    LISTEN      4242/sshd
tcp6       0      0 :::80                   :::*                    LISTEN      1338/nginx`,

	'netstat -rn': () => `Kernel IP routing table
Destination     Gateway         Genmask         Flags   MSS Window  irtt Iface
0.0.0.0         10.132.0.1      0.0.0.0         UG        0 0          0 eth0
10.132.0.1      0.0.0.0         255.255.255.255 UH        0 0          0 eth0`,

	// SSH
	ssh: () => `usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-B bind_interface]
           [-b bind_address] [-c cipher_spec] [-D [bind_address:]port]
           [-E log_file] [-e escape_char] [-F configfile] [-I pkcs11]
           [-i identity_file] [-J [user@]host[:port]] [-L address]
           [-l login_name] [-m mac_spec] [-O ctl_cmd] [-o option] [-p port]
           [-Q query_option] [-R address] [-S ctl_path] [-W host:port]
           [-w local_tun[:remote_tun]] destination [command]`,

	'ssh-keygen':
		() => `usage: ssh-keygen [-q] [-b bits] [-C comment] [-f output_keyfile] [-m format]
                  [-t dsa | ecdsa | ecdsa-sk | ed25519 | ed25519-sk | rsa]
                  [-N new_passphrase] [-O option] [-w provider]`,

	'ssh-keygen -t ed25519': () => `Generating public/private ed25519 key pair.
Enter file in which to save the key (/home/zonian/.ssh/id_ed25519):`,

	'ssh-keygen -t rsa': () => `Generating public/private rsa key pair.
Enter file in which to save the key (/home/zonian/.ssh/id_rsa):`,

	// Firewall
	ufw: () => `Usage: ufw COMMAND

Commands:
 enable                          enables the firewall
 disable                         disables the firewall
 default ARG                     set default policy
 logging LEVEL                   set logging to LEVEL
 allow ARGS                      add allow rule
 deny ARGS                       add deny rule
 reject ARGS                     add reject rule
 limit ARGS                      add limit rule
 delete RULE|NUM                 delete RULE
 insert NUM RULE                 insert RULE at NUM
 route RULE                      add route RULE
 route delete RULE|NUM           delete route RULE
 route insert NUM RULE           insert route RULE at NUM
 reload                          reload firewall
 reset                           reset firewall
 status                          show firewall status
 status numbered                 show firewall status as numbered list of RULES
 status verbose                  show verbose firewall status
 show ARG                        show firewall report
 version                         display version information`,

	'ufw status': () => `Status: active

To                         Action      From
--                         ------      ----
22/tcp                     ALLOW       Anywhere
80/tcp                     ALLOW       Anywhere
443/tcp                    ALLOW       Anywhere
22/tcp (v6)                ALLOW       Anywhere (v6)
80/tcp (v6)                ALLOW       Anywhere (v6)
443/tcp (v6)               ALLOW       Anywhere (v6)`,

	'ufw status verbose': () => `Status: active
Logging: on (low)
Default: deny (incoming), allow (outgoing), disabled (routed)
New profiles: skip

To                         Action      From
--                         ------      ----
22/tcp                     ALLOW IN    Anywhere
80/tcp                     ALLOW IN    Anywhere
443/tcp                    ALLOW IN    Anywhere`,

	'ufw enable': () =>
		`Command may disrupt existing ssh connections. Proceed with operation (y|n)?`,

	'ufw disable': () => `Firewall stopped and disabled on system startup`,

	'ufw allow': (port) => {
		if (!port) return "ERROR: Need 'to' or 'from' clause";
		return `Rule added
Rule added (v6)`;
	},

	'ufw deny': (port) => {
		if (!port) return "ERROR: Need 'to' or 'from' clause";
		return `Rule added
Rule added (v6)`;
	},

	// Iptables
	iptables: () => `iptables v1.8.7

Usage: iptables -[ACD] chain rule-specification [options]
       iptables -I chain [rulenum] rule-specification [options]
       iptables -R chain rulenum rule-specification [options]
       iptables -D chain rulenum [options]
       iptables -[LS] [chain [rulenum]] [options]
       iptables -[FZ] [chain] [options]
       iptables -[NX] chain
       iptables -E old-chain-name new-chain-name
       iptables -P chain target [options]
       iptables -h (print this help information)

Commands:
  --append  -A chain            Append to chain
  --check   -C chain            Check for the existence of a rule
  --delete  -D chain            Delete matching rule from chain
  --delete  -D chain rulenum    Delete rule rulenum (1 = first) from chain
  --insert  -I chain [rulenum]  Insert in chain as rulenum (default 1=first)
  --replace -R chain rulenum    Replace rule rulenum (1 = first) in chain
  --list    -L [chain [rulenum]] List the rules in a chain or all chains
  --flush   -F [chain]          Delete all rules in  chain or all chains
  --zero    -Z [chain [rulenum]] Zero counters in chain or all chains`,

	'iptables -L': () => `Chain INPUT (policy ACCEPT)
target     prot opt source               destination
ACCEPT     tcp  --  anywhere             anywhere             tcp dpt:ssh
ACCEPT     tcp  --  anywhere             anywhere             tcp dpt:http
ACCEPT     tcp  --  anywhere             anywhere             tcp dpt:https

Chain FORWARD (policy ACCEPT)
target     prot opt source               destination

Chain OUTPUT (policy ACCEPT)
target     prot opt source               destination`,

	'iptables -L -n': () => `Chain INPUT (policy ACCEPT)
target     prot opt source               destination
ACCEPT     tcp  --  0.0.0.0/0            0.0.0.0/0            tcp dpt:22
ACCEPT     tcp  --  0.0.0.0/0            0.0.0.0/0            tcp dpt:80
ACCEPT     tcp  --  0.0.0.0/0            0.0.0.0/0            tcp dpt:443`,

	'iptables -S': () => `-P INPUT ACCEPT
-P FORWARD ACCEPT
-P OUTPUT ACCEPT
-A INPUT -p tcp -m tcp --dport 22 -j ACCEPT
-A INPUT -p tcp -m tcp --dport 80 -j ACCEPT
-A INPUT -p tcp -m tcp --dport 443 -j ACCEPT`,

	// Firewalld
	'firewall-cmd': () => `Usage: firewall-cmd [OPTIONS...]

General Options
  -h, --help           Prints a short help text and exists
  -V, --version        Print the version string of firewalld
  -q, --quiet          Do not print status messages

Status Options
  --state              Return and print firewalld state
  --reload             Reload firewall and keep state information
  --complete-reload    Reload firewall and lose state information
  --runtime-to-permanent  Create permanent from runtime configuration

Zone Options
  --get-default-zone   Print default zone for connections and interfaces
  --set-default-zone=<zone>
                       Set default zone
  --get-active-zones   Print currently active zones
  --get-zones          Print predefined zones
  --list-all           List everything added for or enabled in a zone`,

	'firewall-cmd --state': () => `running`,

	'firewall-cmd --get-default-zone': () => `public`,

	'firewall-cmd --get-active-zones': () => `public
  interfaces: eth0`,

	'firewall-cmd --list-all': () => `public (active)
  target: default
  icmp-block-inversion: no
  interfaces: eth0
  sources:
  services: dhcpv6-client http https ssh
  ports:
  protocols:
  masquerade: no
  forward-ports:
  source-ports:
  icmp-blocks:
  rich rules:`,

	'firewall-cmd --list-services': () => `dhcpv6-client http https ssh`,

	'firewall-cmd --list-ports': () => `80/tcp 443/tcp 22/tcp`,

	// File operations
	rm: (...args) => {
		const targets = args.filter((arg) => !arg.startsWith('-'));
		const recursive = args.some((arg) => /^-\w*r/i.test(arg) || arg === '--recursive');
		if (!targets.length) return `rm: missing operand\nTry 'rm --help' for more information.`;
		if (!recursive || !targets.some((target) => /^(\/\*?|~\/?|\*)$/.test(target))) {
			return readOnly('rm')(...args);
		}

		playEffect(document.body, 'meltdown', 4500);
		return `removed '/bin'
removed '/etc'
removed '/home/zonian/projects'
removed '/home/zonian/socials'
removed '/usr/lib/gravity.so'
Segmentation fault (core dumped)

...

Restoring from backup... done.
Yes, we have backups. Do you?`;
	},

	'rm --help': () => `Usage: rm [OPTION]... [FILE]...
Remove (unlink) the FILE(s).

  -f, --force           ignore nonexistent files and arguments, never prompt
  -i                    prompt before every removal
  -I                    prompt once before removing more than three files
  -r, -R, --recursive   remove directories and their contents recursively
  -d, --dir             remove empty directories
  -v, --verbose         explain what is being done
      --help     display this help and exit
      --version  output version information and exit

By default, rm does not remove directories.  Use the --recursive (-r or -R)
option to remove each listed directory, too, along with all of its contents.`,

	// cp
	cp: readOnly('cp'),

	'cp --help': () => `Usage: cp [OPTION]... SOURCE DEST
  or:  cp [OPTION]... SOURCE... DIRECTORY
Copy SOURCE to DEST, or multiple SOURCE(s) to DIRECTORY.

  -a, --archive                same as -dR --preserve=all
  -f, --force                  if an existing destination file cannot be opened, remove it
  -i, --interactive            prompt before overwrite
  -n, --no-clobber             do not overwrite an existing file
  -r, -R, --recursive          copy directories recursively
  -u, --update                 copy only when the SOURCE file is newer
  -v, --verbose                explain what is being done`,

	// mv
	mv: readOnly('mv'),

	'mv --help': () => `Usage: mv [OPTION]... SOURCE DEST
  or:  mv [OPTION]... SOURCE... DIRECTORY
Rename SOURCE to DEST, or move SOURCE(s) to DIRECTORY.

  -f, --force                  do not prompt before overwriting
  -i, --interactive            prompt before overwrite
  -n, --no-clobber             do not overwrite an existing file
  -u, --update                 move only when the SOURCE file is newer
  -v, --verbose                explain what is being done`,

	// chmod
	chmod: readOnly('chmod'),

	'chmod --help': () => `Usage: chmod [OPTION]... MODE[,MODE]... FILE...
  or:  chmod [OPTION]... OCTAL-MODE FILE...
  or:  chmod [OPTION]... --reference=RFILE FILE...
Change the mode of each FILE to MODE.

  -c, --changes          like verbose but report only when a change is made
  -f, --silent, --quiet  suppress most error messages
  -v, --verbose          output a diagnostic for every file processed
  -R, --recursive        change files and directories recursively
      --help     display this help and exit

Each MODE is of the form '[ugoa]*([-+=]([rwxXst]*|[ugo]))+|[-+=][0-7]+'`,

	// chown
	chown: readOnly('chown'),

	'chown --help': () => `Usage: chown [OPTION]... [OWNER][:[GROUP]] FILE...
  or:  chown [OPTION]... --reference=RFILE FILE...
Change the owner and/or group of each FILE to OWNER and/or GROUP.

  -c, --changes          like verbose but report only when a change is made
  -f, --silent, --quiet  suppress most error messages
  -v, --verbose          output a diagnostic for every file processed
  -R, --recursive        operate on files and directories recursively
      --help     display this help and exit`,

	mkdir: readOnly('mkdir'),
	touch: readOnly('touch'),

	// System
	whoami: () => 'zonian',

	clear: () => '',
	cls: () => '',

	dmesg: () => `[    0.000000] Linux version 6.6.9-zonian (zonian@SpanixTeam)
[    0.000000] Command line: BOOT_IMAGE=/vmlinuz root=UUID=...
[    0.000000] x86/fpu: Supporting XSAVE feature 0x001: 'x87 floating point registers'
[    0.000000] x86/fpu: xstate_offset[2]:  576, xstate_sizes[2]:  256
[    1.337420] Coffee subsystem initialized
[   42.424242] All systems operational
[13337.000000] zonian: Ready for production`,

	'dmesg | tail': () => `[13330.123456] eth0: link up, 1000Mbps, full duplex
[13331.234567] docker0: port 1 entered forwarding state
[13332.345678] nginx: Server started successfully
[13333.456789] systemd[1]: Started Daily Cleanup of Temporary Directories
[13334.567890] systemd[1]: Starting Update UTMP about System Boot/Shutdown
[13335.678901] CPU: All processors operational
[13336.789012] Memory: 10GB/16GB available
[13337.000000] zonian: Ready for production`,
	// Disk
	lsblk: () => `NAME   MAJ:MIN RM   SIZE RO TYPE MOUNTPOINTS
nvme0n1  259:0    0   100G  0 disk
├─nvme0n1p1
│      259:1    0   512M  0 part /boot/efi
└─nvme0n1p2
       259:2    0  99.5G  0 part /`,

	'lsblk -f':
		() => `NAME   FSTYPE FSVER LABEL UUID                                 FSAVAIL FSUSE% MOUNTPOINTS
nvme0n1
├─nvme0n1p1
│      vfat   FAT32       1234-5678                               384M    26% /boot/efi
└─nvme0n1p2
       ext4   1.0         a1b2c3d4-e5f6-7890-abcd-ef1234567890     30G    22% /`,

	fdisk: () => `Usage:
 fdisk [options] <disk>      change partition table
 fdisk [options] -l [<disk>] list partition table(s)

Display or manipulate a disk partition table.

Options:
 -b, --sector-size <size>      physical and logical sector size
 -B, --protect-boot            don't erase bootbits when creating a new label
 -c, --compatibility[=<mode>]  mode is 'dos' or 'nondos' (default)
 -L, --color[=<when>]          colorize output (auto, always or never)
 -l, --list                    display partitions and exit`,

	'fdisk -l': () => `Disk /dev/nvme0n1: 100 GiB, 107374182400 bytes, 209715200 sectors
Disk model: Samsung SSD 970 EVO
Units: sectors of 1 * 512 = 512 bytes
Sector size (logical/physical): 512 bytes / 512 bytes
I/O size (minimum/optimal): 512 bytes / 512 bytes
Disklabel type: gpt
Disk identifier: A1B2C3D4-E5F6-7890-ABCD-EF1234567890

Device           Start       End   Sectors  Size Type
/dev/nvme0n1p1    2048   1050623   1048576  512M EFI System
/dev/nvme0n1p2 1050624 209713151 208662528 99.5G Linux filesystem`,

	mount: () => `sysfs on /sys type sysfs (rw,nosuid,nodev,noexec,relatime)
proc on /proc type proc (rw,nosuid,nodev,noexec,relatime)
/dev/nvme0n1p2 on / type ext4 (rw,relatime,errors=remount-ro)
/dev/nvme0n1p1 on /boot/efi type vfat (rw,relatime)
tmpfs on /run type tmpfs (rw,nosuid,nodev,size=1638400k,mode=755)
tmpfs on /dev/shm type tmpfs (rw,nosuid,nodev)`,

	du: () => `Usage: du [OPTION]... [FILE]...
  or:  du [OPTION]... --files0-from=F
Summarize disk usage of the set of FILEs, recursively for directories.

  -a, --all             write counts for all files, not just directories
  -h, --human-readable  print sizes in human readable format
  -s, --summarize       display only a total for each argument`,

	'du -h': () => `4.0K	./.ssh
8.0K	./projects/portfolio
12K	./projects/webapp
24K	./projects
4.0K	./socials
137K	.`,

	'du -sh': () => `137K	.`,
	// File listings
	ls: (...args) => {
		const flags = args.filter((arg) => arg.startsWith('-')).join('');
		const target = firstArgument(args);
		const path = resolvePath(target ?? '.');

		if (!FS.has(path)) return `ls: cannot access '${target}': No such file or directory`;
		if (!isDirectory(path)) return target;

		const items = listDirectory(path).filter(
			({ name }) => /a/i.test(flags) || !name.startsWith('.')
		);
		if (!flags.includes('l')) {
			return items.map(({ name, isDir }) => name + (isDir ? '/' : '')).join('  ');
		}

		const lines = items.map(({ name, path: itemPath, isDir }) => {
			const size = isDir ? 4096 : new Blob([FS.get(itemPath)]).size;
			const mode = isDir ? 'drwxr-xr-x  2' : '-rw-r--r--  1';
			return `${mode} zonian spanixteam ${String(size).padStart(5)} Jan 18 2026 ${name}`;
		});
		return [`total ${items.length * 4}`, ...lines].join('\n');
	},
	ll: (...args) => COMMANDS.ls('-al', ...args),
	la: (...args) => COMMANDS.ls('-A', ...args),

	// File viewers/editors
	cat: (file) => {
		if (!file) return 'Meow. (cat: missing operand)';
		const { error, content } = readFile('cat', file);
		return error ?? content;
	},

	vim: (file) => {
		const { error, content = '' } = file ? readFile('vim', file) : {};
		if (error && !error.endsWith('No such file or directory')) return error;

		const lines = content.split('\n');
		const display = lines.map((line, i) => `${String(i + 1).padStart(4)} ${line}`).join('\n');

		return `${display}
~
~
~                              VIM - Vi IMproved
~                               version 9.0
~
"${file ?? '[No Name]'}" [readonly] ${lines.length}L
Now try to get out. We believe in you.`;
	},
	vi: (file) => COMMANDS.vim(file),
	':q': () => `E37: No write since last change (add ! to override)`,
	':q!': () => `You escaped vim. Fewer people have done it than walked on the Moon.`,
	':wq': () => `E45: 'readonly' option is set (add ! to override)`,
	':x': () => COMMANDS[':wq'](),
	':wq!': () => COMMANDS[':q!'](),
	emacs: () => `A great operating system, lacking only a decent editor.`,

	nano: (file) => {
		const { error, content = '' } = file ? readFile('nano', file) : {};
		if (error && !error.endsWith('No such file or directory')) return error;

		return `  GNU nano 7.2                    ${file ?? 'New Buffer'}

${content}


^G Help      ^O Write Out ^W Where Is  ^K Cut
^X Exit      ^R Read File ^\\ Replace   ^U Paste`;
	},

	// Navigation
	cd: (dir = '~') => {
		const path = resolvePath(dir);
		if (!FS.has(path)) return `cd: ${dir}: No such file or directory`;
		if (!isDirectory(path)) return `cd: ${dir}: Not a directory`;

		currentDirectory = path;
		promptPath.textContent = path.startsWith(HOME) ? path.replace(HOME, '~') : path;

		const section = path.match(/^\/home\/zonian\/(projects|socials)$/)?.[1];
		if (section) document.getElementById(section).scrollIntoView();
		return '';
	},

	history: (flag) => {
		if (flag === '-c') {
			commandHistory = [];
			historyIndex = 0;
			store('terminal_history', commandHistory);
			return 'History cleared. We never saw anything.';
		}
		return commandHistory.map((cmd, i) => `${String(i + 1).padStart(5)}  ${cmd}`).join('\n');
	},

	pwd: () => currentDirectory,

	// Git
	git: (subcommand) =>
		subcommand && !subcommand.startsWith('-')
			? `git: '${subcommand}' is not a git command. See 'git --help'.`
			: GIT_USAGE,

	'git --version': () => `git version 2.40.1`,
	'git -v': () => `git version 2.40.1`,

	'git status': () => `On branch main
Your branch is up to date with 'origin/main'.

nothing to commit, working tree clean`,

	'git log': () => `commit 7f8a9b2c1d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a (HEAD -> main)
Author: Zonian <zonian@spanix.team>
Date:   Sun Jan 18 13:37:00 2026 +0000

    Update portfolio with new projects`,

	'git log --oneline': () => `7f8a9b2 (HEAD -> main) Update portfolio
1a2b3c4 Add terminal
2b3c4d5 Implement carousel`,

	'git branch': () => `* main`,

	'git pull': () => `Already up to date.`,

	'git push': () => `Everything up-to-date`,

	'git push --force': () => `Your teammates have been notified. Run.`,

	'git blame': () => `100% (You, just now) It was like that when I got here`,

	'git commit': () => `[main ${Math.random().toString(16).slice(2, 9)}] ${pick([
		'fix',
		'fix the fix',
		'it works now, do not ask',
		'final version (2)',
		'remove console.log',
		'asdfgh'
	])}
 1 file changed, 1 insertion(+), 1337 deletions(-)`,

	'git clone': (repository) =>
		repository
			? `Cloning into '${repository.split('/').pop().replace('.git', '')}'...
fatal: the frog is using all the bandwidth`
			: `fatal: You must specify a repository to clone.`,

	// NPM
	npm: () => `npm <command>

Usage:

npm install        install all the dependencies in your project
npm install <foo>  add the <foo> dependency to your project
npm test           run this project's tests
npm run <foo>      run the script named <foo>
npm <command> -h   quick help on <command>
npm -l             display usage info for all commands
npm help <term>    search for help on <term>
npm help npm       more involved overview

All commands:

    access, adduser, audit, bugs, cache, ci, completion,
    config, dedupe, deprecate, diff, dist-tag, docs, doctor,
    edit, exec, explain, explore, find-dupes, fund, get, help,
    init, install, link, logout, ls, outdated, owner, pack,
    ping, pkg, prefix, profile, prune, publish, rebuild, repo,
    restart, root, run-script, search, set, shrinkwrap, star,
    stars, start, stop, team, test, token, uninstall, unpublish,
    unstar, update, version, view, whoami

Specify configs in the ini-formatted file:
    /home/zonian/.npmrc
or on the command line via: npm <command> --key=value`,

	'npm -v': () => `10.2.4`,
	'npm --version': () => `10.2.4`,
	'npm install': () => `npm WARN deprecated: This is a simulated terminal`,
	'npm start': () => `npm ERR! Missing script: "start"`,
	'npm test': () => `npm ERR! Missing script: "test"`,

	// PNPM
	pnpm: () => `Usage: pnpm [options] <command>

Commands:
  add                  Add new dependencies
  install              Install all dependencies
  update               Update dependencies
  remove               Remove dependencies
  run                  Run a script defined in the package.json
  test                 Run tests
  start                Start the application

Options:
  -v, --version        Show version number
  -h, --help           Show help`,

	'pnpm -v': () => `8.15.0`,
	'pnpm --version': () => `8.15.0`,

	// Node
	node: () => `Welcome to Node.js v20.11.0.
Type ".help" for more information.`,

	'node -v': () => `v20.11.0`,
	'node --version': () => `v20.11.0`,

	// Python
	python: () => `Python 3.11.7 (main, Jan 18 2026, 13:37:00)
Type "help", "copyright", "credits" or "license" for more information.
>>>`,

	python3: () => `Python 3.11.7 (main, Jan 18 2026, 13:37:00)
Type "help", "copyright", "credits" or "license" for more information.
>>>`,

	'python --version': () => `Python 3.11.7`,
	'python3 --version': () => `Python 3.11.7`,

	pip: () => `Usage:   
  pip <command> [options]

Commands:
  install                     Install packages.
  download                    Download packages.
  uninstall                   Uninstall packages.
  freeze                      Output installed packages in requirements format.
  list                        List installed packages.
  show                        Show information about installed packages.
  search                      Search PyPI for packages.`,

	'pip --version': () => `pip 23.3.2 from /usr/lib/python3.11/site-packages/pip (python 3.11)`,

	// Go
	go: () => `Go is a tool for managing Go source code.

Usage:

	go <command> [arguments]

The commands are:

	bug         start a bug report
	build       compile packages and dependencies
	clean       remove object files and cached files
	doc         show documentation for package or symbol
	env         print Go environment information
	fix         update packages to use new APIs
	fmt         gofmt (reformat) package sources
	generate    generate Go files by processing source
	get         add dependencies to current module and install them
	install     compile and install packages and dependencies
	list        list packages or modules
	mod         module maintenance
	run         compile and run Go program
	test        test packages
	tool        run specified go tool
	version     print Go version
	vet         report likely mistakes in packages`,

	'go version': () => `go version go1.21.5 linux/amd64`,

	// Rust
	rust: () => `Rust is installed!

Try: rustc --version`,

	rustc: () => `Usage: rustc [OPTIONS] INPUT

Options:
    -h, --help          Display this message
    --version           Print version info and exit`,

	'rustc --version': () => `rustc 1.75.0 (82e1608df 2023-12-21)`,

	cargo: () => `Rust's package manager

USAGE:
    cargo [OPTIONS] [SUBCOMMAND]

OPTIONS:
    -V, --version           Print version info and exit
    -h, --help              Print help information

Some common cargo commands are:
    build       Compile the current package
    check       Analyze the current package and report errors
    clean       Remove the target directory
    doc         Build this package's and its dependencies' documentation
    new         Create a new cargo package
    init        Create a new cargo package in an existing directory
    run         Run a binary or example of the local package
    test        Run the tests
    bench       Run the benchmarks
    update      Update dependencies listed in Cargo.lock
    search      Search registry for crates
    publish     Package and upload this package to the registry`,

	'cargo --version': () => `cargo 1.75.0 (1d8b05cdd 2023-11-20)`,

	// Docker
	docker: () => `Usage:  docker [OPTIONS] COMMAND

A self-sufficient runtime for containers

Common Commands:
  run         Create and run a new container from an image
  exec        Execute a command in a running container
  ps          List containers
  build       Build an image from a Dockerfile
  pull        Download an image from a registry
  push        Upload an image to a registry
  images      List images
  login       Log in to a registry
  logout      Log out from a registry
  search      Search Docker Hub for images
  version     Show the Docker version information
  info        Display system-wide information`,

	'docker --version': () => `Docker version 24.0.7, build afdd53b`,
	'docker -v': () => `Docker version 24.0.7, build afdd53b`,

	'docker ps': () => `CONTAINER ID   IMAGE          COMMAND                  STATUS         PORTS
a1b2c3d4e5f6   nginx:latest   "/docker-entrypoint.…"   Up 42 days     0.0.0.0:80->80/tcp
7g8h9i0j1k2l   node:20        "docker-entrypoint.s…"   Up 42 days     0.0.0.0:3000->3000/tcp`,

	'docker images': () => `REPOSITORY   TAG       IMAGE ID       CREATED        SIZE
nginx        latest    a1b2c3d4e5f6   2 weeks ago    142MB
node         20        7g8h9i0j1k2l   3 weeks ago    1.09GB
postgres     15        m3n4o5p6q7r8   4 weeks ago    379MB`,

	// Kubectl
	kubectl: () => `kubectl controls the Kubernetes cluster manager.

 Find more information at: https://kubernetes.io/docs/reference/kubectl/

Basic Commands (Beginner):
  create          Create a resource from a file or from stdin
  expose          Take a replication controller, service, deployment or pod
  run             Run a particular image on the cluster
  set             Set specific features on objects

Basic Commands (Intermediate):
  explain         Get documentation for a resource
  get             Display one or many resources
  edit            Edit a resource on the server
  delete          Delete resources by file names, stdin, resources and names`,

	'kubectl version': () => `Client Version: v1.28.4
Server Version: v1.28.4`,

	'kubectl get pods': () => `NAME                          READY   STATUS    RESTARTS   AGE
portfolio-deploy-1337-abc     1/1     Running   0          42d
api-server-2048-def           1/1     Running   0          42d`,

	uname: () => `Linux`,
	'uname -a': () => `Linux SpanixTeam 6.6.9-zonian #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux`,
	'uname -r': () => `6.6.9-zonian`,
	'uname -n': () => `SpanixTeam`,

	ps: () => `  PID TTY          TIME CMD
 1337 pts/0    00:00:00 bash
 2048 pts/0    00:00:01 vim
 3141 pts/0    00:00:00 node
 4096 pts/0    00:00:00 ps`,

	'ps aux': () => `USER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root         1  0.0  0.1 168888  9876 ?        Ss   00:00   0:01 /sbin/init
zonian    1337  0.1  0.2 123456 12345 pts/0    Ss   13:37   0:00 -bash
zonian    2048  0.3  0.5 234567 23456 pts/0    S+   13:37   0:01 vim
zonian    3141  1.2  1.0 345678 34567 pts/0    S+   13:38   0:00 node`,

	top: () => `top - 13:37:00 up 42 days, 13:37, 1 user, load average: 1.33, 7.00, 4.20
Tasks: 137 total, 1 running, 136 sleeping, 0 stopped, 0 zombie
%Cpu(s): 13.7 us,  4.2 sy,  0.0 ni, 81.4 id,  0.3 wa,  0.0 hi,  0.4 si
MiB Mem : 16384.0 total,  8192.0 free,  6144.0 used,  2048.0 buff/cache
MiB Swap:  4096.0 total,  4096.0 free,     0.0 used. 10240.0 avail Mem

  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
 1337 zonian    20   0  123456  12345   8192 S  13.7   0.1   1:42.00 node
 2048 zonian    20   0   45678   4567   3456 S   4.2   0.0   0:13.37 vim`,

	htop: () => `  1[||||||||||||100.0%]   Tasks: 42, 137 thr; 1 running
  2[||||||      60.0%]     Load average: 1.33 7.00 4.20
  3[|||         30.0%]     Uptime: 42 days, 13:37:00
  4[|           10.0%]
  Mem[||||||8192M/16.0G]
  Swp[      0K/4.00G]

  PID USER      PRI  NI  VIRT   RES   SHR S CPU% MEM%   TIME+  Command
 1337 zonian     20   0  120M  12M  8192 S 13.7  0.1  1:42.00 node server.js
 2048 zonian     20   0   44M 4.5M  3456 S  4.2  0.0  0:13.37 vim index.html`,

	df: () => `Filesystem     1K-blocks      Used Available Use% Mounted on
/dev/nvme0n1p2  41943040   8388608  31457280  22% /
tmpfs            8192000         0   8192000   0% /dev/shm
/dev/nvme0n1p1    524288    131072    393216  26% /boot/efi`,

	'df -h': () => `Filesystem      Size  Used Avail Use% Mounted on
/dev/nvme0n1p2   40G  8.0G   30G  22% /
tmpfs           7.9G     0  7.9G   0% /dev/shm
/dev/nvme0n1p1  512M  128M  384M  26% /boot/efi`,

	free: () => `              total        used        free      shared  buff/cache   available
Mem:       16777216     6291456     8388608           0     2097152    10485760
Swap:       4194304           0     4194304`,

	'free -h':
		() => `              total        used        free      shared  buff/cache   available
Mem:           16G         6.0G        8.0G          0B        2.0G         10G
Swap:         4.0G          0B        4.0G`,

	date: () => new Date().toString(),
	uptime: () => `13:37:00 up 42 days, 13:37, 1 user, load average: 1.33, 7.00, 4.20`,

	tree: (dir = '.') => {
		const root = resolvePath(dir);
		if (!isDirectory(root)) return `${dir} [error opening dir]`;

		const branch = (path, indent) =>
			listDirectory(path)
				.filter(({ name }) => !name.startsWith('.'))
				.flatMap((item, i, items) => {
					const last = i === items.length - 1;
					const line = `${indent}${last ? '└──' : '├──'} ${item.name}`;
					return item.isDir
						? [line, ...branch(item.path, `${indent}${last ? '    ' : '│   '}`)]
						: [line];
				});
		return [dir, ...branch(root, '')].join('\n');
	},

	// Fun
	fortune: () =>
		pick([
			'The code works. Do not touch it.',
			'It works on my machine.',
			'There are two hard things in Computer Science: cache invalidation, naming things, and off-by-one errors.',
			'Debugging is twice as hard as writing the code in the first place.',
			'Code never lies, comments sometimes do.',
			'You will find a missing semicolon. It will not be the bug.',
			'A TODO from 2019 is thinking about you.',
			'Your next deploy will be on a Friday.',
			'There is no cloud. It is just a computer nobody restarted.',
			'Nos vemos en el futuro ( • ֊ • )╯'
		]),

	cowsay: (...args) => {
		const words = (args.join(' ') || 'Have you mooed today?').split(/\s+/);
		const lines = [''];
		for (const word of words) {
			const line = lines.at(-1);
			if (line && line.length + word.length >= 40) lines.push(word);
			else lines[lines.length - 1] = line ? `${line} ${word}` : word;
		}

		const width = Math.max(...lines.map((line) => line.length));
		const bubble = lines.map((line, i) => {
			let [left, right] = ['|', '|'];
			if (lines.length === 1) [left, right] = ['<', '>'];
			else if (i === 0) [left, right] = ['/', '\\'];
			else if (i === lines.length - 1) [left, right] = ['\\', '/'];
			return `${left} ${line.padEnd(width)} ${right}`;
		});

		return ` ${'_'.repeat(width + 2)}
${bubble.join('\n')}
 ${'-'.repeat(width + 2)}
        \\   ^__^
         \\  (oo)\\_______
            (__)\\       )\\/\\
                ||----w |
                ||     ||`;
	},

	lolcat: (...args) => args.join(' ') || `usage: <command> | lolcat, like 'neofetch | lolcat'`,

	frog: () => `      _______
     |       |
     |_______|
   __|_______|__
     (O)---(O)
    /         \\
   (  \\_____/  )
    \\___>o<___/

A gentleman and a scholar. Ribbit.`,
	rana: () => COMMANDS.frog(),
	ribbit: () => COMMANDS.frog(),

	futuro: () => {
		const format = (date) =>
			date
				.toLocaleString('en-US', {
					month: 'short',
					day: '2-digit',
					year: 'numeric',
					hour: '2-digit',
					minute: '2-digit'
				})
				.toUpperCase();
		const destination = new Date();
		destination.setFullYear(destination.getFullYear() + 1 + Math.floor(Math.random() * 99));

		return `[TIME CIRCUITS ON]

DESTINATION TIME     ${format(destination)}
PRESENT TIME         ${format(new Date())}
LAST TIME DEPARTED   ${format(new Date(1985, 9, 26, 1, 21))}

Flux capacitor: fluxing
Speed: 88 mph

Nos vemos en el futuro ( • ֊ • )╯`;
	},
	future: () => COMMANDS.futuro(),
	delorean: () => COMMANDS.futuro(),

	'do a barrel roll': () => {
		playEffect(sections[currentSection], 'barrel-roll', 1500);
		return 'Peppy would be proud.';
	},
	barrelroll: () => COMMANDS['do a barrel roll'](),

	'8ball': (...question) =>
		question.length
			? pick([
					'It is certain.',
					'Yes, but not in production.',
					'Ask again after coffee.',
					'The logs say no.',
					'Undefined.',
					'Only if you write tests.',
					'Signs point to a caching issue.'
				])
			: `8ball: ask me something, like '8ball should I deploy today?'`,

	coinflip: () => pick(['Heads', 'Tails', 'It landed on its edge. Fix it on Monday.']),
	flip: () => '(╯°□°)╯︵ ┻━┻',
	unflip: () => '┬─┬ノ( º _ ºノ)',
	yes: (word = 'y') => `${`${word}\n`.repeat(30)}^C`,
	btw: () => 'I use Spanix Linux, btw.',
	hello: () => 'Hi! Type help to look around.',
	hi: () => COMMANDS.hello(),
	hola: () => '¡Hola! Escribe help para curiosear.',
	who: () => `zonian   tty1    Jan 18 13:37
you      pts/0   ${new Date().toTimeString().slice(0, 5)} (just looking around)`,

	man: (page) => {
		if (!page) return 'What manual page do you want?';
		if (page === 'man') return 'Man, that is recursive.';
		return Object.hasOwn(COMMANDS, page)
			? `The manual for ${page} is one line long: run it and see.`
			: `No manual entry for ${page}`;
	},
	which: (name) =>
		name && Object.hasOwn(COMMANDS, name) ? `/usr/bin/${name}` : `${name ?? 'which'} not found`,
	make: (target) =>
		target
			? `make: *** No rule to make target '${target}'.  Stop.`
			: 'make: *** No targets specified and no makefile found.  Stop.',

	sudo: (...args) => {
		const command = args.join(' ');
		if (!command) return 'usage: sudo <command>';
		if (/^rm\b/.test(command)) return COMMANDS.rm(...args.slice(1));
		if (args[0] === 'cat' && resolvePath(args[1]) === `${HOME}/.secrets`) {
			return `[sudo] password for zonian: ********

1. The frog wrote most of this site.
2. There is a command hidden in hexadecimal.
3. The cake is a lie.`;
		}
		return `[sudo] password for zonian:
zonian is not in the sudoers file. This incident will be reported.`;
	},

	sl: () => `      ====        ________                ___________
  _D _|  |_______/        \\__I_I_____===__|_________|
   |(_)---  |   H\\________/ |   |        =|___ ___|
   /     |  |   H  |  |     |   |         ||_| |_||
  |      |  |   H  |__--------------------| [___] |
  | ________|___H__/__|_____/[][]~\\_______|       |
  |/ |   |-----------I_____I [][] []  D   |=======|
__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|
 |/-=|___|=    ||    ||    ||    |_____/~\\___/
  \\_/      \\O=====O=====O=====O_/      \\_/

You might have meant 'ls'...`,

	neofetch: () => `                   -\`                zonian@SpanixTeam
                  .o+\`               --------------------
                 \`ooo/               OS: Spanix Linux x86_64
                \`+oooo:              Kernel: 6.6.9-zonian
               \`+oooooo:             Uptime: 42 days, 13 hours
               -+oooooo+:            Shell: bash 5.2.21
             \`/:-:++oooo+:           Terminal: WebTTY
            \`/++++/+++++++:          CPU: Coffee Lake (8) @ 4.2GHz
           \`/++++++++++++++:         Memory: 6144MiB / 16384MiB`,

	ping: (...args) => {
		const host = args.find((arg) => !/^(-.*|\d+)$/.test(arg));
		if (!host) return 'ping: usage error: Destination address required';

		const byte = () => Math.floor(Math.random() * 256);
		const times = Array.from({ length: 4 }, () => Math.random() * 20 + 10);
		const average = times.reduce((sum, time) => sum + time) / times.length;
		const ttl = Math.floor(Math.random() * 10) + 54;

		return `PING ${host} (${byte()}.${byte()}.${byte()}.${byte()}) 56(84) bytes of data.
${times.map((time, i) => `64 bytes from ${host}: icmp_seq=${i + 1} ttl=${ttl} time=${time.toFixed(1)} ms`).join('\n')}

--- ${host} ping statistics ---
4 packets transmitted, 4 received, 0% packet loss, time 3003ms
rtt min/avg/max = ${Math.min(...times).toFixed(1)}/${average.toFixed(1)}/${Math.max(...times).toFixed(1)} ms`;
	},

	curl: async (...args) => {
		const target = firstArgument(args);
		if (!target) return "curl: try 'curl --help' for more information";

		const url = /^https?:\/\//.test(target) ? target : `https://${target}`;
		try {
			const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
			const head = `HTTP/1.1 ${response.status} ${response.statusText}
Content-Type: ${response.headers.get('content-type')}
Date: ${new Date().toUTCString()}`;
			if (args.includes('-I') || args.includes('--head')) return head;

			const data = await response.text();
			const body = data.slice(0, 2000) + (data.length > 2000 ? '\n\n... (truncated)' : '');
			return args.includes('-v') || args.includes('--verbose') ? `${head}\n\n${body}` : body;
		} catch {
			return `curl: (7) Failed to connect to ${target}
Either it is down or CORS said no. Try 'curl zonian.dev' or 'curl api.github.com/zen'`;
		}
	},

	wget: (...args) => {
		const url = firstArgument(args);
		if (!url) return 'wget: missing URL';
		if (args.includes('-q')) return '';

		return `--${new Date().toISOString()}--  ${url}
Resolving ${url}... done.
Connecting to ${url}... connected.
HTTP request sent, awaiting response... 200 OK
Length: unspecified [text/html]
Saving to: '/dev/null'

/dev/null           100%[===================>]  12.34K

Saved to '/dev/null'. It is very safe there.`;
	},

	echo: (...args) => {
		const variables = {
			PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
			USER: 'zonian',
			HOME,
			PWD: currentDirectory,
			SHELL: '/bin/bash',
			ANSWER: '42'
		};
		return args
			.join(' ')
			.replace(/^(["'])(.*)\1$/, '$2')
			.replace(/\$(\w+)/g, (_, name) => variables[name.toUpperCase()] ?? '');
	},

	exit: () => `logout\n\nConnection to SpanixTeam closed.`,

	// Easter eggs
	easteregg: () => {
		if (!konamiActivated) {
			return `Access Denied.

The secret commands are locked.
Perhaps you need to enter a special code first...

Hint: ↑ ↑ ↓ ↓ ← → ← → B A`;
		}

		return `Hidden commands unlocked:
  xkcd               XKCD reference
  reddit             Front page of the internet
  hackernews         Hacker News
  stackoverflow      Copy paste solutions
  github-octodex     GitHub mascots
  nmap               Network scanner
  metasploit         Penetration testing
  wireshark          Packet analyzer
  burpsuite          Web security
  john               Password cracker
  hashcat            Hash cracker  
  aircrack-ng        WiFi cracking
  theansweris42      Ultimate answer
  hack               Hacking sequence
  coffee             Essential fuel
  starwars           A long time ago...
  lotr               One does not simply...
  portal             Thinking with portals
  matrix             Enter the Matrix
  konami             Konami code details
  xyzzy              Nothing happens
  sql                Little Bobby Tables says hi
  xss                Do not try this at home
  rm -rf /           What could go wrong?
  do a barrel roll   Z or R twice
  sudo cat .secrets  Shhh
  sudo make me a sandwich

Type any command to try it out.`;
	},

	konami: () => `KONAMI CODE ACTIVATED!

 ██████╗ ██████╗ ███╗   ██╗████████╗██████╗  █████╗ 
██╔════╝██╔═══██╗████╗  ██║╚══██╔══╝██╔══██╗██╔══██╗
██║     ██║   ██║██╔██╗ ██║   ██║   ██████╔╝███████║
██║     ██║   ██║██║╚██╗██║   ██║   ██╔══██╗██╔══██║
╚██████╗╚██████╔╝██║ ╚████║   ██║   ██║  ██║██║  ██║
 ╚═════╝ ╚═════╝ ╚═╝  ╚═══╝   ╚═╝   ╚═╝  ╚═╝╚═╝  ╚═╝

Type 'easteregg' to see hidden commands.`,

	theansweris42:
		() => `The Answer to the Ultimate Question of Life, the Universe, and Everything is...

42

"I think the problem is that you've never actually known what the question is."`,

	hack: () => `[INITIALIZING HACK SEQUENCE]

> Scanning network...
> Exploiting vulnerabilities...
> [████████████████████] 100%

ACCESS GRANTED

Just kidding. This is a portfolio website.`,

	coffee: () => `    (  )   (   )  )
     ) (   )  (  (
     ( )  (    ) )
     _____________
    <_____________> ___
    |   COFFEE      | |
 ___|             |\\___/
/    \\___________/    \\

System performance: +300%`,

	matrix: () => {
		setTimeout(matrixRain, 2500);
		return `Wake up, Neo...
The Matrix has you...
Follow the white rabbit.

Knock, knock, Neo.`;
	},

	starwars: () => `A long time ago in a galaxy far, far away...

Episode IV: A NEW PORTFOLIO

It is a period of civil war. Rebel developers,
striking from a hidden terminal, have won their
first victory against the evil Framework Empire.`,

	lotr: () => `One does not simply walk into production.

Its servers are guarded by more than just firewalls.
There are bugs there that do not sleep.`,

	portal: () => `Now you're thinking with portals.

    🔵          🟠

This was a triumph. I'm making a note here: huge success.

"The cake is a lie."`,

	xyzzy: () => `Nothing happens.

(But somewhere, a text adventure enthusiast smiles)`,

	'sudo make me a sandwich': () => `Okay.

[Making sandwich...]

Here is your sandwich. Enjoy!`,

	xkcd: () => {
		if (!konamiActivated) return COMMANDS.easteregg();
		return `XKCD - A webcomic of romance, sarcasm, math, and language.

Popular: #149 (sudo), #303 (Compiling), #327 (Bobby Tables)`;
	},

	reddit: () => {
		if (!konamiActivated) return COMMANDS.easteregg();
		return `Reddit: The Front Page of the Internet

r/programming, r/webdev, r/linux, r/unixporn`;
	},

	hackernews: () => {
		if (!konamiActivated) return COMMANDS.easteregg();
		return `Hacker News - News for nerds

Top stories about new frameworks, side projects, and "Ask HN"`;
	},

	stackoverflow: () => {
		if (!konamiActivated) return COMMANDS.easteregg();
		return `Stack Overflow

1. Google error
2. Click Stack Overflow link
3. Copy answer
4. Profit`;
	},

	'github-octodex': () => {
		if (!konamiActivated) return COMMANDS.easteregg();
		return `GitHub Octodex - Home of Octocat variations

Octocat, Droidtocat, Mona Lisa Octocat, and more!`;
	},

	nmap: () => {
		if (!konamiActivated) return COMMANDS.easteregg();
		return `Nmap - Network Mapper

Starting Nmap scan...
Host is up (0.00042s latency).
PORT     STATE SERVICE
22/tcp   open  ssh
80/tcp   open  http
443/tcp  open  https`;
	},

	metasploit: () => {
		if (!konamiActivated) return COMMANDS.easteregg();
		return `Metasploit Framework

msf6 > 

For educational purposes only.`;
	},

	wireshark: () => {
		if (!konamiActivated) return COMMANDS.easteregg();
		return `Wireshark - Network Protocol Analyzer

Capturing on 'eth0'
Packets: 1337`;
	},

	burpsuite: () => {
		if (!konamiActivated) return COMMANDS.easteregg();
		return `Burp Suite - Web Security Testing

Proxy running on 127.0.0.1:8080`;
	},

	john: () => {
		if (!konamiActivated) return COMMANDS.easteregg();
		return `John the Ripper - Password Cracker

Loaded 1337 password hashes
Use strong passwords, folks.`;
	},

	hashcat: () => {
		if (!konamiActivated) return COMMANDS.easteregg();
		return `hashcat - Advanced Password Recovery

Session: hashcat
Status: Running
Speed: 1337.0 kH/s`;
	},

	'aircrack-ng': () => {
		if (!konamiActivated) return COMMANDS.easteregg();
		return `Aircrack-ng - WiFi Security

Reading packets...
KEY FOUND!

Secure your WiFi, please.`;
	},

	sql: () => {
		if (!konamiActivated) return COMMANDS.easteregg();
		return `SQL Injection - OWASP Top 10

username: admin' OR '1'='1
Result: Bypassed authentication

Always use prepared statements!`;
	},

	xss: () => {
		if (!konamiActivated) return COMMANDS.easteregg();
		return `Cross-Site Scripting (XSS)

<script>alert('XSS')</script>

Always sanitize your inputs.`;
	},
	'\x68\x69\x64\x64\x65\x6e': () => `Congratulations! You found the hidden command!

This is hex-encoded: \\x68\\x69\\x64\\x64\\x65\\x6e

"The best place to hide a secret is in plain sight."`
};

const terminalInput = document.getElementById('terminal-input');
const terminalOutput = document.getElementById('terminal-output');
const promptPath = document.getElementById('prompt-path');
const cursor = document.getElementById('cursor');
const hasMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

let commandHistory = loadStored('terminal_history', []);
if (!Array.isArray(commandHistory)) commandHistory = [];
let historyIndex = commandHistory.length;
let outputTimeout;
let outputId = 0;

// Visual effects

function playEffect(target, className, duration) {
	target.classList.add(className);
	setTimeout(() => target.classList.remove(className), duration);
}

function matrixRain() {
	if (document.querySelector('.matrix-rain')) return;

	const canvas = document.createElement('canvas');
	canvas.className = 'matrix-rain';
	canvas.width = window.innerWidth;
	canvas.height = window.innerHeight;
	document.body.append(canvas);

	const context = canvas.getContext('2d');
	const size = 16;
	const glyphs = 'アイウエオカキクケコサシスセソタチツテト0123456789ZONIAN';
	const drops = Array.from({ length: Math.ceil(canvas.width / size) }, () =>
		Math.floor((Math.random() * -canvas.height) / size)
	);
	context.font = `${size}px monospace`;

	const rain = setInterval(() => {
		context.fillStyle = 'rgba(0, 0, 0, 0.06)';
		context.fillRect(0, 0, canvas.width, canvas.height);
		context.fillStyle = '#00ff41';
		drops.forEach((y, x) => {
			context.fillText(pick([...glyphs]), x * size, y * size);
			drops[x] = y * size > canvas.height && Math.random() > 0.97 ? 0 : y + 1;
		});
	}, 50);

	const stop = () => {
		clearInterval(rain);
		clearTimeout(limit);
		canvas.remove();
		document.removeEventListener('keydown', stop);
	};
	const limit = setTimeout(stop, 12000);
	document.addEventListener('keydown', stop);
	canvas.addEventListener('click', (e) => {
		e.stopPropagation();
		stop();
	});
}

// Running commands

const FILTERS = {
	cowsay: (text) => COMMANDS.cowsay(text),
	lolcat: (text) => text,
	rev: (text) =>
		text
			.split('\n')
			.map((line) => [...line].reverse().join(''))
			.join('\n'),
	grep: (text, ...args) => {
		const word = (firstArgument(args) ?? '').replace(/^["']|["']$/g, '').toLowerCase();
		return text
			.split('\n')
			.filter((line) => line.toLowerCase().includes(word))
			.join('\n');
	},
	head: (text) => text.split('\n').slice(0, 10).join('\n'),
	tail: (text) => text.split('\n').slice(-10).join('\n'),
	wc: (text) => `${text.split('\n').length} lines, ${text.length} characters`
};

// Finds the longest known command ("apt install") and passes the rest as arguments
function findCommand(input) {
	const [name, ...rest] = input.split(/\s+/);
	const words = [name.toLowerCase(), ...rest];

	for (let length = words.length; length > 0; length--) {
		const key = words.slice(0, length).join(' ');
		const match = [key, key.toLowerCase()].find((option) => Object.hasOwn(COMMANDS, option));
		if (match) return { run: COMMANDS[match], args: words.slice(length) };
	}
	return null;
}

async function executeCommand(text) {
	const input = text.replace(/\s*\|\s*/g, ' | ');
	const [first, ...filters] = findCommand(input)?.args.includes('|')
		? input.split('|').map((part) => part.trim())
		: [input];
	const missing = [first, ...filters]
		.map((part, i) => [part.split(/\s+/)[0], i])
		.find(([name, i]) => (i ? !Object.hasOwn(FILTERS, name) : !findCommand(first)));

	if (missing) {
		showTerminalOutput(`bash: ${missing[0]}: command not found`, 'error');
		return;
	}

	const { run, args } = findCommand(first);
	let output = run(...args);

	if (output instanceof Promise) {
		showTerminalOutput('Fetching...', 'warning');
		output = await output;
	}
	for (const filter of filters) {
		const [name, ...filterArgs] = filter.split(/\s+/);
		output = FILTERS[name](output, ...filterArgs);
	}

	if (output) showTerminalOutput(output, /^lolcat\b/.test(filters.at(-1)) ? 'lolcat' : 'success');
	else hideTerminalOutput();
}

async function showTerminalOutput(text, type = 'success') {
	const id = ++outputId;
	clearTimeout(outputTimeout);
	terminalOutput.className = `terminal-output show ${type}`;
	terminalOutput.classList.toggle('columns', /\S {3,}\S|^ {4,}\S/m.test(text));
	terminalOutput.textContent = '';

	for (const line of text.split('\n')) {
		terminalOutput.append(`${line}\n`);
		terminalOutput.scrollTop = terminalOutput.scrollHeight;
		await new Promise((resolve) => setTimeout(resolve, 15));
		// Another command started or the terminal was closed
		if (id !== outputId) return;
	}

	outputTimeout = setTimeout(hideTerminalOutput, 60000);
}

function hideTerminalOutput() {
	outputId++;
	clearTimeout(outputTimeout);
	terminalOutput.classList.remove('show');
}

// Input

function setInput(value) {
	terminalInput.value = value;
	adjustInput();
}

function adjustInput() {
	const { length } = terminalInput.value;
	// The font is monospace, so one character is one "ch"
	terminalInput.style.width = `${Math.max(3, length + 1)}ch`;
	cursor.style.left = `min(${length - 0.5}ch, 100% - 1ch)`;
}

function moveInHistory(step) {
	historyIndex = Math.min(commandHistory.length, Math.max(0, historyIndex + step));
	setInput(commandHistory[historyIndex] ?? '');
}

function complete() {
	const words = terminalInput.value.split(' ');
	const last = words.pop();
	let options;

	if (words.length) {
		const folder = last.slice(0, last.lastIndexOf('/') + 1);
		options = listDirectory(resolvePath(folder || '.'))
			.filter(
				({ name }) => !name.startsWith('.') || last.slice(folder.length).startsWith('.')
			)
			.map(({ name, isDir }) => folder + name + (isDir ? '/' : ''));
	} else {
		options = [...new Set(Object.keys(COMMANDS).map((key) => key.split(' ')[0]))].filter(
			(name) => name !== '\x68\x69\x64\x64\x65\x6e'
		);
	}

	options = options.filter((option) => option.startsWith(last));
	if (!options.length) return;

	let common = options[0];
	while (!options.every((option) => option.startsWith(common))) common = common.slice(0, -1);
	if (options.length === 1 && !common.endsWith('/')) common += ' ';

	if (common === last) showTerminalOutput(options.join('  '));
	else setInput([...words, common].join(' '));
}

function submit() {
	const input = terminalInput.value.trim();
	setInput('');
	if (!input) return;
	// Closes the on-screen keyboard, which would cover the answer
	if (!hasMouse) terminalInput.blur();

	commandHistory = [...commandHistory, input].slice(-HISTORY_LIMIT);
	historyIndex = commandHistory.length;
	store('terminal_history', commandHistory);

	window.umami?.track?.('terminal', { input });
	executeCommand(input);
}

terminalInput.addEventListener('input', adjustInput);

terminalInput.addEventListener('keydown', (e) => {
	if (e.isComposing) return;

	if (e.key === 'ArrowUp') moveInHistory(-1);
	else if (e.key === 'ArrowDown') moveInHistory(1);
	else if (e.key === 'Enter') submit();
	else if (e.key === 'Tab' && !e.shiftKey && terminalInput.value) complete();
	else if (e.key === 'l' && e.ctrlKey) hideTerminalOutput();
	else return;

	e.preventDefault();
});

const KONAMI =
	'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a'.split(' ');
let pressedKeys = [];

document.addEventListener('keydown', (e) => {
	if (!e.key) return;
	if (e.key === 'Escape') hideTerminalOutput();

	const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
	pressedKeys = [...pressedKeys, key].slice(-KONAMI.length);
	if (pressedKeys.join() === KONAMI.join()) {
		e.preventDefault();
		konamiActivated = true;
		store('terminal_konami', true);
		setInput('');
		showTerminalOutput(COMMANDS.konami());
	}
});

document.addEventListener('click', (e) => {
	if (e.target.closest('.command-line')) terminalInput.focus();
	else if (!terminalOutput.contains(e.target)) hideTerminalOutput();
});

adjustInput();

// On touch screens this would open the keyboard
if (hasMouse) {
	terminalInput.focus({ preventScroll: true });
}

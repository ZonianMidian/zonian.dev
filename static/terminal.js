let konamiActivated = false;
let konamiCode = [];
const konamiSequence = [
	'ArrowUp',
	'ArrowUp',
	'ArrowDown',
	'ArrowDown',
	'ArrowLeft',
	'ArrowRight',
	'ArrowLeft',
	'ArrowRight',
	'b',
	'a'
];

const FILES = {
	'README.md': `# Zonian Portfolio

Built with vanilla HTML, CSS, and JavaScript.
No frameworks. No dependencies. Just code.

"Talk is cheap. Show me the code." - Linus Torvalds

## Stack
- HTML5
- CSS3
- JavaScript (ES6+)
- Pure vanilla, no jQuery, no React, no Vue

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
SUPPORT_URL="https://zonian.dev/socials"
BUG_REPORT_URL="https://zonian.dev/projects"
LOGO=spanix`,

	'/etc/hostname': 'SpanixTeam',

	'/etc/hosts': `127.0.0.1	localhost
127.0.1.1	SpanixTeam
::1		localhost ip6-localhost ip6-loopback
ff02::1		ip6-allnodes
ff02::2		ip6-allrouters`
};

const COMMANDS = {
	help: () => `Available commands:
  help           Show this message
  ls             List directory contents
  cat            Read files
  whoami         Print current user
  uname          System information
  ps             Process status
  top            System monitor
  df             Disk space
  free           Memory usage
  history        Command history
  clear          Clear terminal
  pwd            Print working directory
  cd             Change directory
  sudo           Execute as superuser
  exit           Close terminal
  neofetch       System info display
  htop           Interactive process viewer
  vim            Text editor
  nano           Text editor
  rm             Remove files
  echo           Display message
  date           Show current date/time
  uptime         System uptime
  man            Manual pages
  tree           Directory tree
  fortune        Random fortune
  cowsay         Cow ASCII art
  sl             Steam Locomotive
  apt            Package manager (Debian/Ubuntu)
  pacman         Package manager (Arch)
  nix            Package manager (NixOS)
  dnf            Package manager (Fedora)
  systemctl      System control
  journalctl     System logs
  ip             Network config
  ping           Network ping
  ssh            Secure shell
  git            Version control
  docker         Container management
  kubectl        Kubernetes control
  curl           Transfer data from URLs
  wget           Download files
  
${konamiActivated ? "Type 'easteregg' for hidden commands" : 'There might be more... try the Konami Code'}`,

	ls: () => `drwxr-xr-x  5 zonian spanixteam  4096 Jan 18 2026 projects
drwxr-xr-x  3 zonian spanixteam  4096 Jan 18 2026 socials
drwx------  2 zonian spanixteam  4096 Jan 18 2026 .ssh
-rw-r--r--  1 zonian spanixteam  1337 Jan 18 2026 README.md
-rw-r--r--  1 zonian spanixteam   420 Jan 18 2026 .secrets
-rw-r--r--  1 zonian spanixteam  2048 Jan 18 2026 konami.txt
-rw-r--r--  1 zonian spanixteam   666 Jan 18 2026 .plan
-rw-r--r--  1 zonian spanixteam  3526 Jan 18 2026 .bashrc`,

	'ls -la': () => `total 64
drwxr-xr-x  8 zonian spanixteam  4096 Jan 18 2026 .
drwxr-xr-x 12 root   root        4096 Jan 18 2026 ..
-rw-------  1 zonian spanixteam  3251 Jan 18 2026 .bash_history
-rw-r--r--  1 zonian spanixteam   220 Jan 18 2026 .bash_logout
-rw-r--r--  1 zonian spanixteam  3526 Jan 18 2026 .bashrc
drwx------  2 zonian spanixteam  4096 Jan 18 2026 .cache
-rw-r--r--  1 zonian spanixteam   807 Jan 18 2026 .profile
-rw-r--r--  1 zonian spanixteam   420 Jan 18 2026 .secrets
drwx------  2 zonian spanixteam  4096 Jan 18 2026 .ssh
-rw-r--r--  1 zonian spanixteam  2048 Jan 18 2026 konami.txt
-rw-r--r--  1 zonian spanixteam   666 Jan 18 2026 .plan
drwxr-xr-x  5 zonian spanixteam  4096 Jan 18 2026 projects
drwxr-xr-x  3 zonian spanixteam  4096 Jan 18 2026 socials`,

	'ls -lh': () => `total 64K
drwxr-xr-x  5 zonian spanixteam  4.0K Jan 18 2026 projects
drwxr-xr-x  3 zonian spanixteam  4.0K Jan 18 2026 socials
drwx------  2 zonian spanixteam  4.0K Jan 18 2026 .ssh
-rw-r--r--  1 zonian spanixteam  1.3K Jan 18 2026 README.md
-rw-r--r--  1 zonian spanixteam   420 Jan 18 2026 .secrets
-rw-r--r--  1 zonian spanixteam  3.4K Jan 18 2026 .bashrc`,

	'ls .ssh': () => `total 16K
-rw-------  1 zonian spanixteam  3.2K Jan 18 2026 id_ed25519
-rw-r--r--  1 zonian spanixteam   745 Jan 18 2026 id_ed25519.pub
-rw-r--r--  1 zonian spanixteam  2.1K Jan 18 2026 known_hosts
-rw-r--r--  1 zonian spanixteam   442 Jan 18 2026 config`,

	cat: (file) => {
		if (!file) return "cat: missing operand\nTry 'cat --help' for more information.";
		const content = FILES[file] || FILES['/home/zonian/' + file];
		if (content === 'Permission denied') return `cat: ${file}: Permission denied`;
		return content || `cat: ${file}: No such file or directory`;
	},

	vim: (file) => {
		if (!file) file = '[No Name]';
		const content = FILES[file] || FILES['/home/zonian/' + file] || '';
		if (content === 'Permission denied') return `vim: ${file}: Permission denied`;

		const lines = content.split('\n');
		const lineCount = lines.length;
		const display = lines.map((line, i) => `${String(i + 1).padStart(4)} ${line}`).join('\n');

		return `~
~                              VIM - Vi IMproved
~                               version 9.0
~
${display}
~
~
~
                                           ${lineCount},1          All
:q to exit (not really, this is view mode)`;
	},

	nano: (file) => {
		if (!file) file = 'New Buffer';
		const content = FILES[file] || FILES['/home/zonian/' + file] || '';
		if (content === 'Permission denied') return `nano: ${file}: Permission denied`;

		return `  GNU nano 7.2                    ${file}                    

${content}


^G Help      ^O Write Out ^W Where Is  ^K Cut
^X Exit      ^R Read File ^\\ Replace   ^U Paste`;
	},

	whoami: () => 'zonian',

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

	history: () => `    1  cd projects
    2  vim index.html
    3  git status
    4  git commit -m "Update portfolio"
    5  git push origin main
    6  sudo systemctl restart nginx
    7  docker ps
    8  htop
    9  neofetch
   10  history`,

	clear: () => {
		hideTerminalOutput();
		return '';
	},

	pwd: () => `/home/zonian`,

	'cd projects': () => {
		document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
		return '';
	},

	'cd socials': () => {
		document.getElementById('socials')?.scrollIntoView({ behavior: 'smooth' });
		return '';
	},

	'cd ~': () => {
		document.getElementById('profile')?.scrollIntoView({ behavior: 'smooth' });
		return '';
	},

	'cd ..': () => `/home`,
	'cd /': () => `/`,
	'cd .ssh': () => `/home/zonian/.ssh`,

	sudo: () => `[sudo] password for zonian: 
zonian is not in the sudoers file. This incident will be reported.`,

	'sudo !!': () => `[sudo] password for zonian: 
Sorry, try again.
[sudo] password for zonian: 
sudo: 3 incorrect password attempts`,

	'sudo rm -rf /': () => `We trust you have received the usual lecture from the local System
Administrator. It usually boils down to these three things:

    #1) Respect the privacy of others.
    #2) Think before you type.
    #3) With great power comes great responsibility.

[sudo] password for zonian: 
Sorry, user zonian is not allowed to execute '/bin/rm -rf /' as root.`,

	'sudo su': () => `[sudo] password for zonian: 
zonian is not in the sudoers file. This incident will be reported.`,

	'rm -rf /': () => `rm: it is dangerous to operate recursively on '/'
rm: use --no-preserve-root to override this failsafe`,

	'rm -rf *': () => `rm: cannot remove: Permission denied`,

	exit: () => `logout

Connection to SpanixTeam closed.`,

	neofetch: () => `                   -\`                zonian@SpanixTeam
                  .o+\`               --------------------
                 \`ooo/               OS: Spanix Linux x86_64
                \`+oooo:              Kernel: 6.6.9-zonian
               \`+oooooo:             Uptime: 42 days, 13 hours
               -+oooooo+:            Shell: bash 5.2.21
             \`/:-:++oooo+:           Terminal: WebTTY
            \`/++++/+++++++:          CPU: Coffee Lake (8) @ 4.2GHz
           \`/++++++++++++++:         Memory: 6144MiB / 16384MiB`,

	date: () => new Date().toString(),
	uptime: () => `13:37:00 up 42 days, 13:37, 1 user, load average: 1.33, 7.00, 4.20`,

	'man sudo': () => `SUDO(8)                   System Manager's Manual                  SUDO(8)

NAME
     sudo, sudoedit — execute a command as another user

DESCRIPTION
     sudo allows a permitted user to execute a command as the superuser
     or another user, as specified by the security policy.`,

	'man ls': () => `LS(1)                       User Commands                      LS(1)

NAME
       ls - list directory contents

DESCRIPTION
       List  information  about  the FILEs (the current directory by
       default).`,

	tree: () => `home/zonian
├── .ssh
│   ├── id_ed25519
│   ├── id_ed25519.pub
│   └── config
├── projects
│   ├── portfolio
│   └── webapp
├── socials
├── README.md
└── .bashrc`,

	fortune: () => {
		const fortunes = [
			'The code works. Do not touch it.',
			'It works on my machine.',
			'There are two hard things in Computer Science: cache invalidation, naming things, and off-by-one errors.',
			'Debugging is twice as hard as writing the code in the first place.',
			'Code never lies, comments sometimes do.'
		];
		return fortunes[Math.floor(Math.random() * fortunes.length)];
	},

	cowsay: () => ` _____________________
< Have you mooed today? >
 ---------------------
        \\   ^__^
         \\  (oo)\\_______
            (__)\\       )\\/\\
                ||----w |
                ||     ||`,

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

	'apt update': () => `Hit:1 http://archive.ubuntu.com/ubuntu jammy InRelease
Get:2 http://archive.ubuntu.com/ubuntu jammy-updates InRelease [119 kB]
Fetched 119 kB in 1s (119 kB/s)
Reading package lists... Done`,

	'apt upgrade': () => `Reading package lists... Done
Building dependency tree... Done
0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.`,

	'pacman -Syu': () => `:: Synchronizing package databases...
 core is up to date
 extra is up to date
:: Starting full system upgrade...
 there is nothing to do`,

	'nix-env -q': () => `nix-2.13.3
git-2.40.1
vim-9.0.1000
htop-3.2.2`,

	'dnf update': () => `Fedora 39 - x86_64                              42 MB/s
Last metadata expiration check: 0:00:01 ago.
Dependencies resolved.
Nothing to do.
Complete!`,

	'systemctl status nginx': () => `● nginx.service - A high performance web server
     Loaded: loaded (/lib/systemd/system/nginx.service; enabled)
     Active: active (running) since Mon 2025-12-09 00:00:00 UTC; 42 days ago
   Main PID: 1338 (nginx)
      Tasks: 5
     Memory: 12.4M`,

	'journalctl -n 5': () => `-- Logs begin at Mon 2025-12-09 00:00:00 UTC --
Jan 18 13:37:00 SpanixTeam systemd[1]: Started Session 1
Jan 18 13:37:01 SpanixTeam kernel: All systems operational`,

	'ip addr': () => `1: lo: <LOOPBACK,UP> mtu 65536
    inet 127.0.0.1/8 scope host lo
2: eth0: <BROADCAST,MULTICAST,UP> mtu 1500
    inet 10.132.0.2/32 scope global eth0`,

	ping: async (host) => {
		if (!host) return 'ping: usage error: Destination address required';

		const latency = () => (Math.random() * 20 + 10).toFixed(1);
		const ttl = Math.floor(Math.random() * 10) + 54;

		let output = `PING ${host} (${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}) 56(84) bytes of data.\n`;

		for (let i = 1; i <= 4; i++) {
			output += `64 bytes from ${host}: icmp_seq=${i} ttl=${ttl} time=${latency()} ms\n`;
		}

		const avgLatency = latency();
		output += `\n--- ${host} ping statistics ---\n`;
		output += `4 packets transmitted, 4 received, 0% packet loss, time 3003ms\n`;
		output += `rtt min/avg/max/mdev = ${(parseFloat(avgLatency) - 2).toFixed(1)}/${avgLatency}/${(parseFloat(avgLatency) + 2).toFixed(1)}/0.${Math.floor(Math.random() * 900 + 100)} ms`;

		return output;
	},

	ssh: () => `usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] destination [command]`,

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

	'docker ps': () => `CONTAINER ID   IMAGE          COMMAND                  STATUS         PORTS
a1b2c3d4e5f6   nginx:latest   "/docker-entrypoint.…"   Up 42 days     0.0.0.0:80->80/tcp
7g8h9i0j1k2l   node:20        "docker-entrypoint.s…"   Up 42 days     0.0.0.0:3000->3000/tcp`,

	'kubectl get pods': () => `NAME                          READY   STATUS    RESTARTS   AGE
portfolio-deploy-1337-abc     1/1     Running   0          42d
api-server-2048-def           1/1     Running   0          42d`,

	curl: async (url, ...flags) => {
		if (!url) return "curl: try 'curl --help' for more information";

		const headOnly = flags.includes('-I') || flags.includes('--head');
		const verbose = flags.includes('-v') || flags.includes('--verbose');

		try {
			if (verbose) {
				return `* Trying to connect to ${url}...
* Connected
> GET / HTTP/1.1
> Host: ${url}
> User-Agent: curl/8.0.1

< HTTP/1.1 200 OK
Fetching data...`;
			}

			const response = await fetch(
				`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`
			);

			if (headOnly) {
				return `HTTP/1.1 ${response.status} ${response.statusText}
Content-Type: ${response.headers.get('content-type')}
Date: ${new Date().toUTCString()}`;
			}

			const data = await response.text();
			return data.substring(0, 2000) + (data.length > 2000 ? '\n\n... (truncated)' : '');
		} catch (error) {
			return `curl: (6) Could not resolve host: ${url}`;
		}
	},

	wget: async (url, ...flags) => {
		if (!url) return 'wget: missing URL';

		const quiet = flags.includes('-q');

		try {
			if (!quiet) {
				let output = `--${new Date().toISOString()}--  ${url}\n`;
				output += `Resolving ${url}... done.\n`;
				output += `Connecting to ${url}... connected.\n`;
				output += `HTTP request sent, awaiting response... 200 OK\n`;
				output += `Length: unspecified [text/html]\n`;
				output += `Saving to: 'index.html'\n\n`;
				output += `index.html          100%[===================>]  12.34K\n\n`;
				output += `'index.html' saved\n`;

				return output;
			}

			return 'File downloaded successfully.';
		} catch (error) {
			return `wget: unable to resolve host address '${url}'`;
		}
	},

	fetch: async (url, ...flags) => {
		return COMMANDS.curl(url, ...flags);
	},

	echo: (args) => args || '',
	'echo $PATH': () => `/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin`,
	'echo $USER': () => `zonian`,
	'echo $HOME': () => `/home/zonian`,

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
  sql                SQL injection info
  xss                XSS attack info
  theansweris42      Ultimate answer
  hack               Hacking sequence
  coffee             Essential fuel
  starwars           A long time ago...
  lotr               One does not simply...
  portal             Thinking with portals
  matrix             Enter the Matrix
  konami             Konami code details
  xyzzy              Nothing happens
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

	matrix: () => `Wake up, Neo...
The Matrix has you...
Follow the white rabbit.

Knock, knock, Neo.`,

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

let outputTimeout;
const terminalInput = document.getElementById('terminal-input');
const terminalOutput = document.getElementById('terminal-output');
const cursor = document.getElementById('cursor');

document.addEventListener('keydown', (e) => {
	konamiCode.push(e.key);
	konamiCode = konamiCode.slice(-10);

	if (konamiCode.join('') === konamiSequence.join('')) {
		konamiActivated = true;
		showTerminalOutput(COMMANDS.konami(), 'success');
		konamiCode = [];
	}
});

function adjustInputWidth() {
	if (!terminalInput || !cursor) return;

	const text = terminalInput.value;
	const tempSpan = document.createElement('span');
	tempSpan.style.font = window.getComputedStyle(terminalInput).font;
	tempSpan.style.visibility = 'hidden';
	tempSpan.style.position = 'absolute';
	tempSpan.style.whiteSpace = 'pre';
	tempSpan.textContent = text || '';
	document.body.appendChild(tempSpan);

	const textWidth = tempSpan.offsetWidth;
	terminalInput.style.width = Math.max(30, textWidth + 5) + 'px';

	document.body.removeChild(tempSpan);

	const promptSpan = document.querySelector('.command-line');
	if (promptSpan) {
		const promptText = 'zonian@SpanixTeam:~$ ';
		const tempPrompt = document.createElement('span');
		tempPrompt.style.font = window.getComputedStyle(terminalInput).font;
		tempPrompt.style.visibility = 'hidden';
		tempPrompt.style.position = 'absolute';
		tempPrompt.style.whiteSpace = 'pre';
		tempPrompt.textContent = promptText;
		document.body.appendChild(tempPrompt);

		const promptWidth = tempPrompt.offsetWidth - 16;
		document.body.removeChild(tempPrompt);

		if (text.length === 0) {
			cursor.style.left = promptWidth + 'px';
		} else {
			cursor.style.left = Math.min(612, promptWidth + textWidth) + 'px';
		}
	}
}

if (terminalInput) {
	terminalInput.addEventListener('input', adjustInputWidth);
	terminalInput.addEventListener('focus', adjustInputWidth);
	terminalInput.addEventListener('blur', adjustInputWidth);

	terminalInput.addEventListener('keydown', (e) => {
		if (e.key === 'Enter') {
			const input = terminalInput.value.trim();
			terminalInput.value = '';
			adjustInputWidth();

			if (input) {
				try {
					if (window.umami && typeof window.umami.track === 'function') {
						window.umami.track('terminal', { input });
					} else if (typeof window.umami === 'function') {
						window.umami('terminal', { input });
					}
				} catch (err) {}

				executeCommand(input);
			}
		}
	});

	document.querySelector('.command-line')?.addEventListener('click', () => {
		terminalInput.focus();
	});

	adjustInputWidth();

	setTimeout(() => {
		terminalInput.focus();
	}, 100);
}

async function executeCommand(input) {
	const parts = input.split(' ');
	const command = parts[0].toLowerCase();
	const args = parts.slice(1);

	let output;
	let type = 'success';

	if (command === 'cat' || command === 'vim' || command === 'nano') {
		output = COMMANDS[command](args[0]);
	} else if (command === 'ping') {
		output = await COMMANDS.ping(args[0]);
	} else if (command === 'curl' || command === 'wget' || command === 'fetch') {
		showTerminalOutput('Fetching...', 'warning');
		output = await COMMANDS[command](args[0], ...args.slice(1));
	} else if (command === 'echo') {
		const fullCmd = input.toLowerCase();
		if (fullCmd === 'echo $path') output = COMMANDS['echo $PATH']();
		else if (fullCmd === 'echo $user') output = COMMANDS['echo $USER']();
		else if (fullCmd === 'echo $home') output = COMMANDS['echo $HOME']();
		else output = args.join(' ');
	} else {
		output = COMMANDS[input.toLowerCase()] || COMMANDS[command];
		output = typeof output === 'function' ? output() : output;
	}

	if (output === undefined) {
		output = `bash: ${command}: command not found`;
		type = 'error';
	}

	if (output) {
		showTerminalOutput(output, type);
	}
}

async function showTerminalOutput(text, type = 'success') {
	clearTimeout(outputTimeout);
	terminalOutput.className = `terminal-output show ${type}`;
	terminalOutput.textContent = '';

	const lines = text.split('\n');

	for (let i = 0; i < lines.length; i++) {
		terminalOutput.textContent += lines[i] + (i < lines.length - 1 ? '\n' : '');
		terminalOutput.scrollTop = terminalOutput.scrollHeight;
		await new Promise((resolve) => setTimeout(resolve, 15));
	}

	outputTimeout = setTimeout(() => {
		hideTerminalOutput();
	}, 60000);
}

function hideTerminalOutput() {
	clearTimeout(outputTimeout);
	terminalOutput.classList.remove('show');
}

document.addEventListener('click', (e) => {
	if (
		!terminalOutput.contains(e.target) &&
		!document.querySelector('.command-line')?.contains(e.target)
	) {
		hideTerminalOutput();
	}
});

terminalOutput?.addEventListener(
	'wheel',
	(e) => {
		e.stopPropagation();
	},
	{ passive: false }
);

terminalOutput?.addEventListener(
	'touchmove',
	(e) => {
		e.stopPropagation();
	},
	{ passive: false }
);

if (typeof module !== 'undefined' && module.exports) {
	module.exports = { COMMANDS, executeCommand };
}

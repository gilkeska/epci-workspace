#!/usr/bin/env node
/**
 * Ensure the Electron release unpacked under node_modules/electron/dist is complete.
 *
 * Bun's install can leave a partial dist (stub Mach-O without Frameworks). The stock
 * electron/postinstall extract path is unreliable here, so we download the official
 * zip and unpack with unzip, then write path.txt without a trailing newline (required
 * by electron's index.js).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const electronPkg = path.resolve(scriptDir, '../node_modules/electron');

if (!existsSync(electronPkg)) {
	process.exit(0);
}

const pathTxt = path.join(electronPkg, 'path.txt');

function normalizePathTxt() {
	if (!existsSync(pathTxt)) return;
	const raw = readFileSync(pathTxt, 'utf8');
	const trimmed = raw.trim();
	if (raw !== trimmed) {
		writeFileSync(pathTxt, trimmed, 'utf8');
	}
}

function platformBinaryRelative() {
	switch (process.platform) {
		case 'darwin':
			return 'Electron.app/Contents/MacOS/Electron';
		case 'win32':
			return 'electron.exe';
		default:
			return 'electron';
	}
}

function distReady() {
	const rel = platformBinaryRelative();
	const binary = path.join(electronPkg, 'dist', rel);
	if (!existsSync(binary)) return false;

	if (process.platform === 'darwin') {
		return existsSync(
			path.join(electronPkg, 'dist/Electron.app/Contents/Frameworks/Electron Framework.framework/Electron Framework'),
		);
	}
	return true;
}

function darwinArch() {
	let arch = process.arch;
	if (process.platform === 'darwin' && arch === 'x64') {
		try {
			const translated = execFileSync('sysctl', ['-in', 'sysctl.proc_translated'], { encoding: 'utf8' }).trim();
			if (translated === '1') arch = 'arm64';
		} catch {
			// ignore
		}
	}
	return arch;
}

async function installDist() {
	rmSync(path.join(electronPkg, 'dist'), { recursive: true, force: true });
	rmSync(pathTxt, { force: true });

	const require = createRequire(import.meta.url);
	const { downloadArtifact } = require('@electron/get');
	const { version } = require(path.join(electronPkg, 'package.json'));

	const zip = await downloadArtifact({
		version,
		artifactName: 'electron',
		platform: process.platform,
		arch: darwinArch(),
		force: true,
		checksums: require(path.join(electronPkg, 'checksums.json')),
	});

	const dist = path.join(electronPkg, 'dist');
	mkdirSync(dist, { recursive: true });
	execFileSync('unzip', ['-q', '-o', zip, '-d', dist], { stdio: 'inherit' });

	const platformPath = platformBinaryRelative();
	writeFileSync(pathTxt, platformPath, 'utf8');
	writeFileSync(path.join(dist, 'version'), version.replace(/^v/, ''), 'utf8');
}

normalizePathTxt();

if (distReady()) {
	process.exit(0);
}

await installDist();

if (!distReady()) {
	console.error('Electron install is incomplete after ensure-electron.');
	process.exit(1);
}

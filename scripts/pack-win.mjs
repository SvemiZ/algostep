import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const electronDistDir = path.join(rootDir, 'node_modules', 'electron', 'dist');
const releaseRoot = path.join(rootDir, 'release');
const appOutDir = path.join(releaseRoot, 'AlgoStep-win');
const resourcesAppDir = path.join(appOutDir, 'resources', 'app');
const zipOutPath = path.join(releaseRoot, 'AlgoStep-Windows绿色版.zip');

if (!fs.existsSync(electronDistDir)) {
  throw new Error('未找到 node_modules/electron/dist，请先运行 npm install。');
}
if (!fs.existsSync(path.join(rootDir, 'dist', 'index.html'))) {
  throw new Error('未找到 dist/index.html，请先运行 npm run build。');
}
if (!fs.existsSync(path.join(rootDir, 'dist-electron', 'main.cjs'))) {
  throw new Error('未找到 dist-electron/main.cjs，请先运行 npm run build。');
}

console.log('1/4 清理旧的打包目录...');
fs.rmSync(appOutDir, { recursive: true, force: true });
fs.rmSync(zipOutPath, { force: true });
fs.mkdirSync(appOutDir, { recursive: true });

console.log('2/4 复制 Electron Windows 运行时...');
fs.cpSync(electronDistDir, appOutDir, { recursive: true });

const oldExe = path.join(appOutDir, 'electron.exe');
const newExe = path.join(appOutDir, 'AlgoStep.exe');
if (fs.existsSync(oldExe)) {
  fs.renameSync(oldExe, newExe);
}

const defaultAsar = path.join(appOutDir, 'resources', 'default_app.asar');
if (fs.existsSync(defaultAsar)) {
  fs.rmSync(defaultAsar, { force: true });
}

console.log('3/4 写入精简应用资源...');
fs.mkdirSync(resourcesAppDir, { recursive: true });
const rootPkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf-8'));
const minimalPkg = {
  name: rootPkg.name,
  version: rootPkg.version,
  description: rootPkg.description,
  main: 'dist-electron/main.cjs',
};
fs.writeFileSync(
  path.join(resourcesAppDir, 'package.json'),
  JSON.stringify(minimalPkg, null, 2),
  'utf-8'
);

fs.cpSync(path.join(rootDir, 'dist'), path.join(resourcesAppDir, 'dist'), {
  recursive: true,
});
fs.cpSync(
  path.join(rootDir, 'dist-electron'),
  path.join(resourcesAppDir, 'dist-electron'),
  { recursive: true }
);
if (fs.existsSync(path.join(rootDir, 'assets'))) {
  fs.cpSync(path.join(rootDir, 'assets'), path.join(resourcesAppDir, 'assets'), {
    recursive: true,
  });
}

// Helper shortcut creator inside the portable folder for the destination Windows PC
const shortcutBat = `@echo off
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "$Wsh = New-Object -ComObject WScript.Shell; $Dir = '%~dp0'.TrimEnd('\\'); $Desktop = [Environment]::GetFolderPath('Desktop'); $Sc = $Wsh.CreateShortcut((Join-Path $Desktop 'AlgoStep 算法步步录.lnk')); $Sc.TargetPath = Join-Path $Dir 'AlgoStep.exe'; $Sc.WorkingDirectory = $Dir; $Sc.IconLocation = (Join-Path $Dir 'resources\\app\\assets\\icon.ico') + ',0'; $Sc.Save(); Write-Output ('已创建桌面快捷方式：' + $Sc.FullName)"
pause
`;
fs.writeFileSync(path.join(appOutDir, '创建桌面快捷方式.bat'), shortcutBat, 'utf-8');

const readmeTxt = `AlgoStep 算法步步录（Windows 免安装绿色版）

使用步骤：
1. 将整个文件夹解压到常用位置（例如 D:\\AlgoStep）。
2. 双击 AlgoStep.exe 即可直接运行（无需安装 Node.js）。
3. 可双击「创建桌面快捷方式.bat」把带图标的快捷方式放到桌面。
4. 点击左下角「配置 GitHub 云同步」，粘贴你在 GitHub 生成的 gist Token，点击「保存配置并立即同步」即可与另一台电脑自动合并进度。

说明：
- 本地数据自动保存在本文件夹下的 data\\algostep-data.json。
- 你的 GitHub Token 仅保存在本机 data\\sync-config.json，不会上传到云端。
`;
fs.writeFileSync(path.join(appOutDir, '使用说明.txt'), readmeTxt, 'utf-8');

console.log('4/4 压缩生成 Windows 绿色版 zip...');
execFileSync(
  'powershell',
  [
    '-NoProfile',
    '-Command',
    `$ProgressPreference = 'SilentlyContinue'; Compress-Archive -Path '${appOutDir}' -DestinationPath '${zipOutPath}' -Force`,
  ],
  { stdio: 'inherit' }
);

const stat = fs.statSync(zipOutPath);
const sizeMb = (stat.size / (1024 * 1024)).toFixed(1);
console.log(`打包完成：${zipOutPath} (${sizeMb} MB)`);

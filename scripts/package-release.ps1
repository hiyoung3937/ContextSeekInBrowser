$ErrorActionPreference = 'Stop'

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$manifestPath = Join-Path $projectRoot 'manifest.json'
$manifest = Get-Content -Raw -Encoding UTF8 $manifestPath | ConvertFrom-Json

if ($manifest.name -ne 'ContextSeek') {
    throw 'The extension name in manifest.json is not ContextSeek.'
}

$version = $manifest.version
$distDirectory = Join-Path $projectRoot 'dist'
$archivePath = Join-Path $distDirectory "ContextSeek-v$version.zip"

New-Item -ItemType Directory -Force $distDirectory | Out-Null

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$files = @(
    'manifest.json',
    'background.js',
    'shared.js',
    'options.html',
    'options.js',
    'preview.html',
    'preview.js',
    'popup.html',
    'popup.js',
    'styles.css',
    'README.md',
    'README.zh-CN.md',
    'icons/icon16.png',
    'icons/icon32.png',
    'icons/icon48.png',
    'icons/icon128.png'
)

$stream = [System.IO.File]::Create($archivePath)
$archive = [System.IO.Compression.ZipArchive]::new(
    $stream,
    [System.IO.Compression.ZipArchiveMode]::Create
)

try {
    foreach ($relativePath in $files) {
        $platformPath = $relativePath.Replace('/', [System.IO.Path]::DirectorySeparatorChar)
        $sourcePath = Join-Path $projectRoot $platformPath
        if (-not (Test-Path -LiteralPath $sourcePath -PathType Leaf)) {
            throw "Missing release file: $relativePath"
        }
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $archive,
            $sourcePath,
            $relativePath,
            [System.IO.Compression.CompressionLevel]::Optimal
        ) | Out-Null
    }
}
finally {
    $archive.Dispose()
    $stream.Dispose()
}

$checkArchive = [System.IO.Compression.ZipFile]::OpenRead($archivePath)
try {
    $entryNames = $checkArchive.Entries.FullName
    foreach ($requiredEntry in @('manifest.json', 'background.js', 'icons/icon16.png', 'icons/icon128.png')) {
        if ($entryNames -notcontains $requiredEntry) {
            throw "Release validation failed. Missing: $requiredEntry"
        }
    }
}
finally {
    $checkArchive.Dispose()
}

$hash = Get-FileHash -LiteralPath $archivePath -Algorithm SHA256
Write-Output "Archive: $archivePath"
Write-Output "Version: $version"
Write-Output "SHA256: $($hash.Hash)"

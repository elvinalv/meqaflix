$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$backend = Split-Path -Parent $PSScriptRoot
$local = Join-Path $backend '.local'
$data = Join-Path $local 'data'
$port = 27017

function Test-MongoPort {
  $client = New-Object Net.Sockets.TcpClient
  try {
    $client.Connect('127.0.0.1', $port)
    return $true
  } catch {
    return $false
  } finally {
    $client.Dispose()
  }
}

if (Test-MongoPort) {
  Push-Location $backend
  try {
    node -e "const m=require('mongoose');m.connect('mongodb://127.0.0.1:27017/meqaflix',{serverSelectionTimeoutMS:2000}).then(()=>m.connection.db.admin().ping()).then(()=>m.disconnect()).catch(()=>process.exit(1))"
    if ($LASTEXITCODE -ne 0) { throw '27017 portu istifadədədir. MongoDB ilə əlaqə qurulmadı.' }
    Write-Output 'MongoDB hazırdır.'
    return
  } finally {
    Pop-Location
  }
}

New-Item -ItemType Directory -Force -Path $data | Out-Null
$installed = Get-Command mongod.exe -ErrorAction SilentlyContinue
if ($installed) {
  $binary = $installed.Source
} else {
  $version = '8.0.38'
  $folder = "mongodb-win32-x86_64-windows-$version"
  $binary = Join-Path $local "$folder/bin/mongod.exe"
  if (-not (Test-Path -LiteralPath $binary)) {
    $archive = Join-Path $local "mongodb-$version.zip"
    $checksum = '85147ae32f9bb9a2e5a0a3875b0ffcc4423ab7a49bc4f75cb4bbc9811883d3de'
    if (-not (Test-Path -LiteralPath $archive) -or (Get-FileHash $archive -Algorithm SHA256).Hash -ne $checksum) {
      curl.exe -fsSL --retry 2 -o $archive "https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-$version.zip"
      if ($LASTEXITCODE -ne 0) { throw 'MongoDB yüklənmədi.' }
    }
    if ((Get-FileHash $archive -Algorithm SHA256).Hash -ne $checksum) { throw 'MongoDB arxivinin yoxlama cəmi uyğun gəlmir.' }
    tar.exe -xf $archive -C $local "$folder/LICENSE-Community.txt" "$folder/MPL-2" "$folder/README" "$folder/THIRD-PARTY-NOTICES" "$folder/bin/mongod.exe"
    if ($LASTEXITCODE -ne 0) { throw 'MongoDB arxivi açılmadı.' }
    Remove-Item -LiteralPath $archive
  }
}

$log = Join-Path $local 'mongod.log'
$arguments = "--bind_ip 127.0.0.1 --port $port --dbpath `"$data`" --logpath `"$log`" --logappend"
$process = Start-Process -FilePath $binary -ArgumentList $arguments -WindowStyle Hidden -PassThru
for ($i = 0; $i -lt 60; $i++) {
  if ($process.HasExited) { throw 'MongoDB dayandı. .local/mongod.log faylını yoxlayın.' }
  if (Test-MongoPort) {
    Write-Output 'MongoDB hazırdır.'
    return
  }
  Start-Sleep -Milliseconds 400
}
throw 'MongoDB başlama müddətini keçdi. .local/mongod.log faylını yoxlayın.'

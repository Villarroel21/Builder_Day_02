$ErrorActionPreference = 'Continue'
foreach ($check in @(
    @{ Id='01'; Command='node'; Arguments=@('--version') },
    @{ Id='02'; Command='npm.cmd'; Arguments=@('--version') },
    @{ Id='03'; Command='git'; Arguments=@('--version') },
    @{ Id='04'; Command='gh'; Arguments=@('auth','status') },
    @{ Id='05'; Command='git'; Arguments=@('ls-remote','--symref','origin') }
)) {
    if (!(Get-Command $check.Command -ErrorAction SilentlyContinue)) {
        "INF-$($check.Id) FALLIDO herramienta ausente"
        continue
    }
    $arguments = $check.Arguments
    & $check.Command @arguments *> $null
    $state = if ($LASTEXITCODE -eq 0) { 'APROBADO' } else { 'BLOQUEADO' }
    "INF-$($check.Id) $state"
}
$repo = 'Villarroel21/Fiado-Digital-BuilderDay'
$permission = gh repo view $repo --json viewerPermission --jq .viewerPermission 2>$null
if ($permission -in @('ADMIN','MAINTAIN','WRITE')) { 'INF-06 APROBADO' }
else { 'INF-06 BLOQUEADO permiso de escritura sin confirmar' }
$listeners = @(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue)
foreach ($port in 3000..3002) {
    $id = $port - 2979
    $occupied = @($listeners | Where-Object LocalPort -eq $port)
    if ($occupied.Count) {
        foreach ($listener in $occupied) {
            $process = Get-Process -Id $listener.OwningProcess -ErrorAction SilentlyContinue
            "INF-$id FALLIDO puerto $port PID $($listener.OwningProcess) $($process.ProcessName)"
        }
    } elseif (!$listeners.Count) { "INF-$id BLOQUEADO inventario TCP no disponible" }
    else { "INF-$id APROBADO puerto $port libre" }
}
$protected = @('.env', '.env.local', 'apps/portal/.env.local', 'supabase/.temp/project-ref')
foreach ($path in $protected) {
    git check-ignore --quiet -- $path
    if ($LASTEXITCODE -ne 0) { throw "Ruta sensible sin protección: $path" }
}
git check-ignore --quiet -- .env.example
if ($LASTEXITCODE -ne 1) { throw 'Revisar la excepción para .env.example' }
'INF-24 APROBADO reglas de exclusión comprobadas'
$localHead = git rev-parse --verify HEAD 2>$null
$branch = git branch --show-current
$remoteHead = git ls-remote origin "refs/heads/$branch" 2>$null
if ($localHead -and $remoteHead -match "^$localHead\s") { 'INF-25 APROBADO HEAD coincide con el remoto' }
else { 'INF-25 BLOQUEADO HEAD sin respaldo remoto verificado' }

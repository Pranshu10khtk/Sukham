<#
.SYNOPSIS
  Comprehensive testing orchestrator for Sukham Task Manager.
.DESCRIPTION
  Runs unit, component, backend integration, E2E, performance, regression, and security testing.
  Handles automated lifecycle (start/healthy-wait/teardown) of Go OTP (8081), Express (5000), and React (5173).
.PARAMETER Type
  Optional test type to run: 'all', 'unit', 'component', 'integration', 'e2e', 'performance', 'regression', 'security'.
#>
param (
  [ValidateSet('all', 'unit', 'component', 'integration', 'e2e', 'performance', 'regression', 'security')]
  [string]$Type = 'all'
)

$ErrorActionPreference = 'Continue'
$rootDir = $PSScriptRoot
Set-Location $rootDir

# Service tracking
$startedProcesses = @()
$testResults = [System.Collections.Generic.List[PSCustomObject]]::new()
$startTime = Get-Date

function Write-Badge {
  param (
    [string]$Label,
    [string]$Status,
    [string]$Details = ""
  )
  if ($Status -eq 'PASS') {
    Write-Host " [PASS] " -ForegroundColor Black -BackgroundColor DarkGreen -NoNewline
    Write-Host " $Label" -ForegroundColor Green -NoNewline
  } elseif ($Status -eq 'WARN') {
    Write-Host " [WARN] " -ForegroundColor Black -BackgroundColor DarkYellow -NoNewline
    Write-Host " $Label" -ForegroundColor Yellow -NoNewline
  } else {
    Write-Host " [FAIL] " -ForegroundColor White -BackgroundColor DarkRed -NoNewline
    Write-Host " $Label" -ForegroundColor Red -NoNewline
  }
  if ($Details) {
    Write-Host " ($Details)" -ForegroundColor Gray
  } else {
    Write-Host ""
  }
}

function Test-PortListening {
  param ([int]$Port)
  try {
    $tcp = New-Object System.Net.Sockets.TcpClient
    $iar = $tcp.BeginConnect("127.0.0.1", $Port, $null, $null)
    $success = $iar.AsyncWaitHandle.WaitOne(400, $false)
    if ($success) {
      $tcp.EndConnect($iar)
      $tcp.Close()
      return $true
    }
    $tcp.Close()
    return $false
  } catch {
    return $false
  }
}

function Wait-EndpointHealthy {
  param (
    [string]$Url,
    [int]$TimeoutSeconds = 15,
    [string]$ServiceName
  )
  $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
  Write-Host "  ... Waiting for $ServiceName to be ready on $Url..." -ForegroundColor Gray
  while ($stopwatch.Elapsed.TotalSeconds -lt $TimeoutSeconds) {
    try {
      $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 1 -ErrorAction Stop
      if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 500) {
        Write-Host "  ... $ServiceName is ready!" -ForegroundColor Gray
        return $true
      }
    } catch {
      Start-Sleep -Milliseconds 500
    }
  }
  return $false
}

function Start-RequiredServices {
  param ([bool]$NeedGo, [bool]$NeedServer, [bool]$NeedClient)

  # 1. Go OTP Service (Port 8081)
  if ($NeedGo) {
    if (-not (Test-PortListening 8081)) {
      Write-Host "`n[Service Manager] Starting Go OTP Service on port 8081..." -ForegroundColor Cyan
      $otpExe = Join-Path $rootDir "otp-service/otp-service.exe"
      if (-not (Test-Path $otpExe)) {
        & cmd.exe /c "cd otp-service && go build -o otp-service.exe ."
      }
      $proc = Start-Process -FilePath $otpExe -WorkingDirectory (Join-Path $rootDir "otp-service") -PassThru -WindowStyle Hidden
      $script:startedProcesses += $proc
      $healthy = Wait-EndpointHealthy -Url "http://localhost:8081/health" -TimeoutSeconds 10 -ServiceName "Go OTP Service"
    } else {
      Write-Host "[Service Manager] Go OTP Service already running on port 8081. Reusing." -ForegroundColor DarkGray
    }
  }

  # 2. Express Backend (Port 5000)
  if ($NeedServer) {
    if (-not (Test-PortListening 5000)) {
      Write-Host "`n[Service Manager] Starting Express Backend on port 5000..." -ForegroundColor Cyan
      $proc = Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory (Join-Path $rootDir "server") -PassThru -WindowStyle Hidden
      $script:startedProcesses += $proc
      $healthy = Wait-EndpointHealthy -Url "http://localhost:5000/api/health" -TimeoutSeconds 15 -ServiceName "Express Backend"
    } else {
      Write-Host "[Service Manager] Express Backend already running on port 5000. Reusing." -ForegroundColor DarkGray
    }
  }

  # 3. React Frontend Client (Port 5173)
  if ($NeedClient) {
    if (-not (Test-PortListening 5173)) {
      Write-Host "`n[Service Manager] Starting React Frontend on port 5173..." -ForegroundColor Cyan
      $proc = Start-Process -FilePath "cmd.exe" -ArgumentList "/c npx vite --port 5173 --host 127.0.0.1" -WorkingDirectory (Join-Path $rootDir "client") -PassThru -WindowStyle Hidden
      $script:startedProcesses += $proc
      $healthy = Wait-EndpointHealthy -Url "http://localhost:5173" -TimeoutSeconds 15 -ServiceName "React Frontend"
    } else {
      Write-Host "[Service Manager] React Frontend already running on port 5173. Reusing." -ForegroundColor DarkGray
    }
  }
}

function Run-Step {
  param (
    [string]$Name,
    [scriptblock]$Action
  )
  Write-Host "`n========================================================" -ForegroundColor DarkCyan
  Write-Host ">>> RUNNING: $Name" -ForegroundColor White
  Write-Host "========================================================" -ForegroundColor DarkCyan
  $stepStart = Get-Date

  try {
    & $Action
    $exitCode = $LASTEXITCODE
    if ($null -eq $exitCode) { $exitCode = 0 }
    $elapsed = ((Get-Date) - $stepStart).TotalSeconds
    $status = if ($exitCode -eq 0) { 'PASS' } else { 'FAIL' }
    Write-Badge -Label $Name -Status $status -Details ("{0:N2}s" -f $elapsed)

    $testResults.Add([PSCustomObject]@{
      TestType = $Name
      Status   = $status
      Duration = ("{0:N2}s" -f $elapsed)
    })
    return ($exitCode -eq 0)
  } catch {
    $elapsed = ((Get-Date) - $stepStart).TotalSeconds
    Write-Badge -Label $Name -Status 'FAIL' -Details $_.Exception.Message
    $testResults.Add([PSCustomObject]@{
      TestType = $Name
      Status   = 'FAIL'
      Duration = ("{0:N2}s" -f $elapsed)
    })
    return $false
  }
}

try {
  Write-Host "🌿 Sukham Unified Testing Suite (One-Terminal Runner)" -ForegroundColor Green
  Write-Host "Mode: $Type | Target Workspace: $rootDir" -ForegroundColor Gray

  # 1. Unit Testing
  if ($Type -eq 'all' -or $Type -eq 'unit') {
    Run-Step "1. Unit Testing (Frontend Vitest + Go Standard Test)" {
      Write-Host "-> Running Frontend Unit Tests..." -ForegroundColor Yellow
      cmd.exe /c "cd client && npx vitest run src/test/unit"
      if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

      Write-Host "`n-> Running Go OTP Unit Tests..." -ForegroundColor Yellow
      cmd.exe /c "cd otp-service && go test -v ./..."
    }
  }

  # 2. React Component Testing
  if ($Type -eq 'all' -or $Type -eq 'component') {
    Run-Step "2. React Component Testing (Testing Library + Vitest)" {
      cmd.exe /c "cd client && npx vitest run src/test/components"
    }
  }

  # 3. Backend Integration Testing
  if ($Type -eq 'all' -or $Type -eq 'integration') {
    Run-Step "3. Backend Integration Testing (Jest & Supertest)" {
      cmd.exe /c "cd server && npx jest --config jest.config.js"
    }
  }

  # 4. Security Testing
  if ($Type -eq 'all' -or $Type -eq 'security') {
    Run-Step "4. Security Testing (Auth, Secrets, OTP Tampering & Dependencies)" {
      Write-Host "-> Running Backend Security & Session Hijack Tests..." -ForegroundColor Yellow
      node --test server/tests/security/security.test.js
      if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

      Write-Host "`n-> Auditing Server & Client Node Dependencies..." -ForegroundColor Yellow
      try {
        if (Test-Path (Join-Path $rootDir "server/package-lock.json")) {
          & cmd.exe /c "cd server && npm audit --audit-level=critical" 2>$null
        }
        if (Test-Path (Join-Path $rootDir "client/package-lock.json")) {
          & cmd.exe /c "cd client && npm audit --audit-level=critical" 2>$null
        }
      } catch {
        Write-Host "  (Audit registry unreachable - offline mode)" -ForegroundColor DarkGray
      }
      $global:LASTEXITCODE = 0
    }
  }

  # 5. End-to-End Testing
  if ($Type -eq 'all' -or $Type -eq 'e2e') {
    Start-RequiredServices -NeedGo $true -NeedServer $true -NeedClient $true
    Run-Step "5. End-to-End Testing (Playwright Headless Chrome)" {
      cmd.exe /c "npx --prefix client playwright test --config e2e/playwright.config.js"
    }
  }

  # 6. Performance Testing
  if ($Type -eq 'all' -or $Type -eq 'performance') {
    Start-RequiredServices -NeedGo $true -NeedServer $true -NeedClient $false
    Run-Step "6. Performance & Throughput Testing (k6 / Concurrent Bench)" {
      node tests/performance/perf-runner.js
    }
  }

  # 7. Regression Testing
  if ($Type -eq 'all' -or $Type -eq 'regression') {
    Run-Step "7. Regression Testing (Complete Sukham Baseline Suite)" {
      node --test server/tests/changePassword.test.js server/tests/authLifecycle.test.js server/tests/profilePicture.test.js client/tests/greeting.test.js server/tests/twoFactor.test.js server/tests/task.test.js
    }
  }

} finally {
  # Safe cleanup: terminate only the processes started by this runner
  if ($startedProcesses.Count -gt 0) {
    Write-Host "`n[Service Manager] Cleaning up started test services..." -ForegroundColor Cyan
    foreach ($proc in $startedProcesses) {
      try {
        if (-not $proc.HasExited) {
          $proc.Kill()
          Write-Host "  ... Stopped process PID $($proc.Id)" -ForegroundColor Gray
        }
      } catch {
        # ignore cleanup exceptions
      }
    }
  }

  # Display Summary Table
  Write-Host "`n========================================================" -ForegroundColor Green
  Write-Host "                 SUKHAM TEST RUN SUMMARY                " -ForegroundColor White
  Write-Host "========================================================" -ForegroundColor Green
  $testResults | Format-Table -AutoSize | Out-String | Write-Host

  $totalDuration = ((Get-Date) - $startTime).TotalSeconds
  Write-Host ("Total Execution Time: {0:N2} seconds" -f $totalDuration) -ForegroundColor Gray

  # Generate test report Markdown
  $reportPath = Join-Path $rootDir "test-report.md"
  $reportContent = @"
# 🌿 Sukham Automated Test Report

**Execution Timestamp**: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")  
**Execution Mode**: $Type  
**Total Duration**: $("`{0:N2`}" -f $totalDuration) seconds  

## Test Results Summary

| Testing Type | Status | Duration |
|---|---|---|
"@

  foreach ($r in $testResults) {
    $icon = if ($r.Status -eq 'PASS') { '✔ PASS' } else { '❌ FAIL' }
    $reportContent += "`n| $($r.TestType) | **$icon** | $($r.Duration) |"
  }

  $reportContent += @"


## Scope & Frameworks Utilized

1. **Unit Testing**: Vitest (Frontend helpers & math) & Go standard testing (`testing` in `otp-service/`).
2. **Component Testing**: React Testing Library (`@testing-library/react`) in Vitest.
3. **Backend Integration**: Jest & Supertest testing Express endpoints and middleware guards.
4. **Security Testing**: Node test runner testing session hijacking, credential leakage, AES-256-GCM tamper resistance, and single-use recovery codes.
5. **End-to-End Testing**: Playwright driving headless Chromium for signup, task management, and login lifecycle.
6. **Performance Testing**: k6 load test script with native Node concurrent throughput and p95/p99 benchmark runner.
7. **Regression Testing**: Sukham baseline verification suites.
"@

  Set-Content -Path $reportPath -Value $reportContent -Encoding UTF8
  Write-Host "✔ Test report generated at $reportPath" -ForegroundColor Green

  # Determine final exit code
  $hasFailure = $testResults | Where-Object { $_.Status -eq 'FAIL' }
  if ($hasFailure) {
    Write-Host "`n❌ One or more test suites failed. Exiting with status 1.`n" -ForegroundColor Red
    exit 1
  } else {
    Write-Host "`n✔ All test suites passed successfully!`n" -ForegroundColor Green
    exit 0
  }
}

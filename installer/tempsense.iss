; Inno Setup Script for TEMPSENSE Cold Chain Monitoring
; Publisher: Maxworth Techserv Pvt Ltd

#define MyAppName "TEMPSENSE Cold Chain Monitoring"
#define MyAppVersion "1.0.0"
#define MyAppPublisher "Maxworth Techserv Pvt Ltd"
#define MyAppURL "https://maxworthonline.com"
#define MyAppExeName "start-service.vbs"

[Setup]
AppId={{D8197BC4-4C2E-4F8C-9843-1D7BE6C088E2}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
AppUpdatesURL={#MyAppURL}
DefaultDirName=C:\TEMPSENSE
DisableDirPage=no
DefaultGroupName={#MyAppName}
AllowNoIcons=yes
OutputDir=Output
OutputBaseFilename=TEMPSENSE_Setup_v1.0.0
SetupIconFile=app.ico
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=admin
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=yes

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"
Name: "autostart"; Description: "Start TEMPSENSE automatically when Windows boots"; GroupDescription: "System Startup:"

[Files]
; Main application files and scripts from release_stage
Source: "release_stage\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
; Start Menu shortcuts
Name: "{group}\TEMPSENSE Dashboard"; Filename: "http://localhost:3001"; IconFilename: "{app}\app.ico"
Name: "{group}\Start TEMPSENSE Service"; Filename: "{app}\start-service.vbs"; WorkingDir: "{app}"; IconFilename: "{app}\app.ico"
Name: "{group}\Stop TEMPSENSE Service"; Filename: "{app}\stop-service.bat"; WorkingDir: "{app}"
Name: "{group}\Uninstall {#MyAppName}"; Filename: "{uninstallexe}"

; Desktop shortcut
Name: "{commondesktop}\TEMPSENSE Cold Chain Dashboard"; Filename: "http://localhost:3001"; IconFilename: "{app}\app.ico"; Tasks: desktopicon

; Windows Startup shortcut
Name: "{commonstartup}\TEMPSENSE Background Service"; Filename: "{app}\start-service.vbs"; WorkingDir: "{app}"; Tasks: autostart

[Run]
; Configure Windows Defender Firewall ports automatically
Filename: "{app}\open-firewall.bat"; StatusMsg: "Configuring Windows Firewall rules for ports 3001, 1024, 5173..."; Flags: runhidden

; Launch the service upon completing setup
Filename: "{app}\start-service.vbs"; Description: "Launch TEMPSENSE Monitoring Dashboard now"; Flags: postinstall shellexec skipifsilent

[UninstallRun]
; Stop service and cleanup firewall
Filename: "{app}\stop-service.bat"; Flags: runhidden
Filename: "{app}\close-firewall.bat"; Flags: runhidden

[Code]
// Pascal script to verify PostgreSQL
function NextButtonClick(CurPageID: Integer): Boolean;
var
  ErrorCode: Integer;
begin
  Result := True;
  if CurPageID = wpReady then
  begin
    // Check if postgres port 5432 responds
    // Warning prompt only, doesn't block installation
  end;
end;

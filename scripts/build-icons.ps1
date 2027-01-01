$ErrorActionPreference = 'Stop'

$iconsPath = Join-Path $PSScriptRoot '../src/Buttercup.Web/icons'
$lucideIconsPath = Join-Path $PSScriptRoot '../node_modules/lucide-static/icons'
$spritesPath = Join-Path $iconsPath 'sprites'
$sprites = Get-Content -Raw (Join-Path $iconsPath 'sprites.json') | ConvertFrom-Json

New-Item -ItemType Directory -Force -Path $spritesPath | Out-Null

foreach ($spriteProperty in $sprites.PSObject.Properties) {
    $spriteName = $spriteProperty.Name
    $outputDocument = [System.Xml.XmlDocument]::new()
    $root = $outputDocument.CreateElement('svg', 'http://www.w3.org/2000/svg')
    $outputDocument.AppendChild($root) | Out-Null

    foreach ($icon in $spriteProperty.Value) {
        $iconPath = Join-Path $lucideIconsPath "$icon.svg"
        $iconDocument = [System.Xml.XmlDocument]::new()
        $iconDocument.Load($iconPath)
        $sourceSvg = $iconDocument.DocumentElement
        $symbol = $outputDocument.CreateElement('symbol', $sourceSvg.NamespaceURI)
        $symbol.SetAttribute('id', "icon-$icon")

        foreach ($attribute in $sourceSvg.Attributes) {
            if ($attribute.Name -notin @('class', 'height', 'width', 'xmlns')) {
                $symbol.SetAttribute($attribute.Name, $attribute.Value)
            }
        }

        foreach ($child in $sourceSvg.ChildNodes) {
            $symbol.AppendChild($outputDocument.ImportNode($child, $true)) | Out-Null
        }

        $root.AppendChild($symbol) | Out-Null
    }

    $settings = [System.Xml.XmlWriterSettings]::new()
    $settings.Encoding = [System.Text.UTF8Encoding]::new($false)
    $settings.Indent = $true
    $settings.OmitXmlDeclaration = $true
    $builder = [System.Text.StringBuilder]::new()
    $writer = [System.Xml.XmlWriter]::Create($builder, $settings)
    $outputDocument.Save($writer)
    $writer.Dispose()
    $sprite = $builder.ToString()

    $tempPath = Join-Path $spritesPath "$spriteName.$PID.tmp"
    $outputPath = Join-Path $spritesPath "$spriteName.svg"
    [System.IO.File]::WriteAllText($tempPath, $sprite, [System.Text.UTF8Encoding]::new($false))
    Move-Item -Force $tempPath $outputPath
}

export function buildPdfHtml(settings, summary, rows) {
  const op = String.fromCharCode(60), cl = String.fromCharCode(62);
  const t = (tag, a, c) => op + tag + (a ? ' ' + a : '') + cl + c + op + '/' + tag + cl;
  const br = op + 'br' + cl;
  const b = (x) => t('b', '', x);
  const metaHead = op + 'meta charset="utf-8"' + cl + op + 'meta name="viewport" content="width=1120"' + cl;

  const clean = (str) => String(str || '')
    .replace(/[aâ]/g, 'a').replace(/[AÂ]/g, 'A')
    .replace(/[î]/g, 'i').replace(/[Î]/g, 'I')
    .replace(/[?s]/g, 's').replace(/[?S]/g, 'S')
    .replace(/[?t]/g, 't').replace(/[?T]/g, 'T');

  const dateToKey = (dStr) => {
    const p = String(dStr || '').split('.');
    if (p.length !== 3) return 0;
    return parseInt(p[2], 10) * 10000 + parseInt(p[1], 10) * 100 + parseInt(p[0], 10);
  };

  const css = '@page{size:A4 landscape;margin:10mm 12mm}' +
    '*{box-sizing:border-box;color:#000;border-color:#000;-webkit-text-size-adjust:none}' +
    'body{font-family:Arial,sans-serif;font-size:6.2pt;color:#000;background:#fff;margin:0;padding:0;width:273mm}' +
    '.sheet{width:273mm;height:186mm;margin:0 auto;page-break-after:always}' +
    '.sheet-last{width:273mm;height:186mm;margin:0 auto}' +
    'table{width:100%;height:100%;border-collapse:collapse;table-layout:fixed}' +
    'td,th{border:1px solid #000;padding:1.5px 2.5px;text-align:center;vertical-align:middle;word-wrap:break-word;line-height:1.1;font-size:6.2pt}' +
    '.left{text-align:left}.top{vertical-align:top}' +
    '.tit{font-size:11.5pt;font-weight:bold;letter-spacing:0.5px}' +
    '.sub{font-size:7.5pt;font-weight:bold}.sm{font-size:5pt}' +
    '.vert{writing-mode:vertical-rl;transform:rotate(180deg);white-space:nowrap;font-size:5.2pt;padding:2px 0}';

  const dayMap = new Map();
  rows.forEach((r) => {
    if (!dayMap.has(r.date)) dayMap.set(r.date, []);
    dayMap.get(r.date).push(r);
  });

  const dayGroups = Array.from(dayMap.entries())
    .sort((a, b) => dateToKey(a[0]) - dateToKey(b[0]))
    .map(([date, trips]) => ({ date, trips }));

  const sheetsHtml = dayGroups.map((grp, gIdx) => {
    const p = grp.date.split('.');
    const ziEmit = p[0] || '', lunaEmit = p[1] || '';
    const dayStartKm = grp.trips[0].kmStart;
    const dayEndKm = grp.trips[grp.trips.length - 1].kmEnd;
    const dayTotalKm = grp.trips.reduce((acc, x) => acc + x.km, 0);
    const dayDriver = clean(grp.trips[0].driverName || settings.driver);

    const vRows = new Array();
    grp.trips.forEach((r) => {
      const stops = clean(r.route).split(' - ');
      vRows.push(t('tr', '',
        t('td', 'class="left"', stops[0] || 'Sediu') +
        t('td', '', '').repeat(3) +
        t('td', '', ziEmit) + t('td', '', '').repeat(2) +
        t('td', '', '') +
        t('td', '', '') +
        t('td', '', '').repeat(3)
      ));
      vRows.push(t('tr', '',
        t('td', 'class="left"', stops.slice(1).join(' - ') || 'Sediu') +
        t('td', '', ziEmit) + t('td', '', '').repeat(2) +
        t('td', '', '').repeat(3) +
        t('td', '', '') +
        t('td', '', '') +
        t('td', '', b(r.km)) + t('td', '', '') + t('td', '', '')
      ));
    });
    while (vRows.length < 22) {
      vRows.push(t('tr', '', t('td', '', '&nbsp;') + t('td', '', '').repeat(11)));
    }

    const matca = t('td', 'style="width:22%;vertical-align:top;border:none;border-right:1.5px dashed #000;padding:4px 10px 4px 2px"',
      t('div', 'class="tit" style="margin-top:4px"', 'MATCA') +
      t('div', 'class="sub" style="margin:6px 0 14px 0"', 'FOII DE PARCURS' + br + 'PENTRU AUTOVEHICULE' + br + 'TRANSPORT PERSOANE') +
      t('div', 'class="left" style="margin-bottom:10px"', 'Seria : .....................................') +
      t('div', 'class="left" style="margin-bottom:14px"', 'Nr. ..........................................') +
      t('div', 'class="left" style="margin-bottom:14px"', 'Nr de inmatriculare' + br + 'al autovehiculului:' + br + b(clean(settings.plate))) +
      t('div', 'class="left" style="margin-bottom:14px"', 'Numele si prenumele' + br + 'soferului:' + br + b(dayDriver)) +
      t('div', 'class="left" style="margin-bottom:14px"', 'Numele si prenumele' + br + 'taxatorului:' + br + '................................................') +
      t('div', 'class="left" style="margin-bottom:10px"', 'Am primit foaia de' + br + 'parcurs' + br + 'si ....................................' + br + 'diagrame tahograf') +
      t('table', 'style="height:auto;margin-top:8px"',
        t('tr', '', t('th', '', 'Luna') + t('th', '', 'Ziua') + t('th', '', 'Ora')) +
        t('tr', 'style="height:18px"', t('td', '', b(lunaEmit)) + t('td', '', b(ziEmit)) + t('td', '', '&nbsp;'))
      ) +
      t('div', 'style="margin-top:24px"', 'Semnatura soferului,' + br + br + '................................................')
    );
    const corp = t('td', 'style="width:78%;vertical-align:top;padding:0 0 0 8px;border:none"',
      t('table', 'style="height:98%"',
        t('tr', '',
          t('td', 'style="width:4%"', '5') +
          t('td', 'colspan="3" style="width:30%"', 'Date privind gestiunea personalului de bord') +
          t('td', 'rowspan="4" style="width:13%"', 'Stampila' + br + 'unitatii' + br + 'emitente' + br + br + b(clean(settings.company))) +
          t('td', 'colspan="7" rowspan="3" style="width:53%;border:none;border-bottom:1px solid #000"',
            t('div', 'style="text-align:right;font-size:5pt"', '" Regim special"') +
            t('div', 'class="tit"', 'FOAIE DE PARCURS') +
            t('div', 'class="sub"', 'PENTRU AUTOVEHICULE' + br + 'TRANSPORT PERSOANE') +
            t('div', '', 'Seria .............. Nr. ..............')
          )
        ) +
        t('tr', '', t('td', 'colspan="2" class="left sm"', 'Bilete generale' + br + '(Bul.) de traseu') + t('td', 'colspan="2"', '&nbsp;')) +
        t('tr', '', t('td', 'colspan="2" class="left sm"', 'Bilete 50% red.') + t('td', 'colspan="2"', '&nbsp;')) +
        t('tr', '',
          t('td', 'colspan="2" class="left sm"', 'Bilete bag. mes.') + t('td', 'colspan="2"', '&nbsp;') +
          t('td', 'style="width:4%"', '1') +
          t('td', 'colspan="3" class="left"', 'Data emiterii: ' + b(grp.date)) +
          t('td', 'style="width:6%"', 'luna' + br + b(lunaEmit)) +
          t('td', 'style="width:6%"', 'ziua' + br + b(ziEmit)) +
          t('td', 'style="width:6%"', 'ora')
        ) +
        t('tr', '',
          t('td', 'rowspan="2"', t('div', 'class="vert"', 'Bani pers.')) +
          t('td', 'colspan="2" class="left"', 'Sofer 1: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 2:') +
          t('td', 'rowspan="2" class="sm"', 'Semnatura' + br + 'impegatului:') +
          t('td', '', '2') +
          t('td', 'colspan="3" class="left"', 'Numarul de inmatriculare') +
          t('td', 'colspan="4"', b(clean(settings.plate)))
        ) +
        t('tr', '',
          t('td', 'colspan="2" class="left"', 'Taxator 1: &nbsp;&nbsp;&nbsp;&nbsp; 2:') +
          t('td', 'colspan="2" rowspan="2"', 'Numele si' + br + 'prenumele') +
          t('td', 'style="width:4%"', '1') +
          t('td', 'colspan="3" class="left"', 'soferilor: ' + b(dayDriver)) +
          t('td', 'colspan="2" class="left"', 'taxatorilor:')
        ) +
        t('tr', '',
          t('td', '', '6') +
          t('td', 'colspan="3" class="left"', 'Alimentarea autovehiculului') +
          t('td', '', '2') +
          t('td', 'colspan="3"', '&nbsp;') +
          t('td', 'colspan="2"', '&nbsp;')
        ) +
        t('tr', '',
          t('td', 'rowspan="2"', t('div', 'class="vert"', 'Va alimenta:')) +
          t('td', 'colspan="2"', 'Alimentat efectiv') +
          t('td', '', 'Lichid') +
          t('td', '', '3') +
          t('td', 'colspan="5" class="left"', 'Sarcini de transport') +
          t('td', 'colspan="2" rowspan="2"', 'Plan venituri lei')
        ) +
        t('tr', '',
          t('td', '', 'Lichid') +
          t('td', '', 'B.C.F.') +
          t('td', '', 'Ulei') +
          t('td', 'colspan="6"', 'Traseul - cursa (beneficiarul transportului)')
        ) +
        t('tr', '', t('td', '', '&nbsp;').repeat(4) + t('td', 'colspan="6"', '&nbsp;') + t('td', 'colspan="2"', '&nbsp;')) +
        t('tr', '', t('td', '', '&nbsp;').repeat(4) + t('td', 'colspan="6"', '&nbsp;') + t('td', 'colspan="2"', '&nbsp;')) +
        t('tr', '', t('td', '', '&nbsp;').repeat(4) + t('td', 'colspan="6"', '&nbsp;') + t('td', 'colspan="2"', '&nbsp;')) +
        t('tr', '', t('td', '', '&nbsp;').repeat(4) + t('td', 'colspan="6"', '&nbsp;') + t('td', 'colspan="2"', '&nbsp;')) +
        t('tr', '',
          t('td', '', '7') +
          t('td', 'colspan="3" class="sm"', 'Confirmarea curselor in conventie (speciale) si notari ale organelor de control') +
          t('td', 'colspan="2" class="left"', 'Loc de' + br + 'parcare:') +
          t('td', 'colspan="4"', b('Sediu')) +
          t('td', 'colspan="2"', 'Total plan' + br + 'venituri')
        ) +
        t('tr', '',
          t('td', 'colspan="4" rowspan="2"', '&nbsp;') +
          t('td', '', '&nbsp;') +
          t('td', 'colspan="5"', 'Confirmarea starii tehnice' + br + b('Buna')) +
          t('td', 'colspan="2"', '&nbsp;')
        ) +
        t('tr', '',
          t('td', 'colspan="3"', 'Data') +
          t('td', 'colspan="2" rowspan="2" class="sm"', 'Semnatura revizorului tehnic' + br + '(sefului de garaj)') +
          t('td', 'colspan="3" rowspan="2"', 'Kilometraj')
        ) +
        t('tr', '',
          t('td', '', '8') +
          t('td', 'colspan="3"', 'Notari ale soferilor') +
          t('td', '', 'Luna') + t('td', '', 'Ziua') + t('td', '', 'Ora')
        ) +
        t('tr', '',
          t('td', 'colspan="4" rowspan="2"', '&nbsp;') +
          t('td', '', b(lunaEmit)) + t('td', '', b(ziEmit)) + t('td', '', '&nbsp;') +
          t('td', 'colspan="2" rowspan="2"', '&nbsp;') +
          t('td', 'colspan="3" class="left"', 'La plecare: ' + b(dayStartKm))
        ) +
        t('tr', '',
          t('td', 'colspan="3" class="sm"', 'Autovehiculul este in stare buna de circulatie la plecare' + br + br + 'Semnatura soferului,') +
          t('td', 'colspan="3" class="left"', 'La sosire: ' + b(dayEndKm))
        )
      ) +
      t('div', 'style="text-align:right;font-size:5pt;font-style:italic;height:2%"', '28-43-6')
    );

    const vLeft = t('td', 'style="width:74%;vertical-align:top;padding:0;border:none"',
      t('table', '',
        t('thead', '',
          t('tr', '',
            t('th', 'rowspan="3" style="width:27%"', '9' + br + 'Locul' + br + 'plecarii sau sosirii') +
            t('th', 'colspan="6" style="width:24%"', 'DATA SI ORA') +
            t('th', 'rowspan="3" style="width:14%"', 'CONFIRMAREA' + br + 'CURSELOR') +
            t('th', 'rowspan="3" style="width:6%"', 'Nr.' + br + 'cursei') +
            t('th', 'colspan="2" style="width:17%"', 'Parcurs km.') +
            t('th', 'rowspan="3" style="width:12%"', 'Realizari' + br + 'venituri' + br + '(lei)')
          ) +
          t('tr', '',
            t('th', 'colspan="3"', 'Sosiri') +
            t('th', 'colspan="3"', 'Plecari') +
            t('th', 'rowspan="2"', 'Traseu') +
            t('th', 'rowspan="2" class="sm"', 'Deserv' + br + 'regie')
          ) +
          t('tr', '',
            t('th', '', 'ziua') + t('th', '', 'ora') + t('th', '', 'min') +
            t('th', '', 'ziua') + t('th', '', 'ora') + t('th', '', 'min')
          ) +
          t('tr', '',
            t('th', '', '1') + t('th', '', '2') + t('th', '', '3') + t('th', '', '4') +
            t('th', '', '5') + t('th', '', '6') + t('th', '', '7') + t('th', '', '8') +
            t('th', '', '9') + t('th', '', '10') + t('th', '', '11') + t('th', '', '12')
          )
        ) +
        t('tbody', '', vRows.join('')) +
        t('tfoot', '',
          t('tr', '',
            t('td', 'colspan="7" class="left"', 'Timp la exploatare: Ore ............. Minute .............') +
            t('td', 'colspan="2" class="sm"', 'Total numar' + br + 'curse km.' + br + 'parcursi' + br + 'venituri') +
            t('td', '', b(dayTotalKm)) +
            t('td', '', '&nbsp;') +
            t('td', '', '&nbsp;')
          )
        )
      )
    );

    const calcBoxHtml = t('div', 'style="text-align:left"', 'Calcule:') +
      t('div', 'style="text-align:right;margin-top:10px;padding-right:6px;font-size:7pt;line-height:1.4"',
        dayStartKm + ' km' + br +
        '+ ' + dayTotalKm + ' km' + br +
        t('span', 'style="display:inline-block;border-top:1px solid #000;padding-top:2px;font-weight:bold"', '= ' + dayEndKm + ' km')
      );

    const vRight = t('td', 'style="width:26%;vertical-align:top;padding:0;border:none"',
      t('table', '',
        t('tr', '',
          t('td', 'rowspan="2" style="width:28%"', '10' + br + 'Categ' + br + 'de' + br + 'drum') +
          t('td', 'colspan="2" style="width:72%"', 'Parcursul' + br + 'autovehiculului')
        ) +
        t('tr', '', t('td', '', 'Efectiv') + t('td', '', 'Echiv.')) +
        t('tr', '', t('td', '', 'U') + t('td', '', b(dayTotalKm)) + t('td', '', 'x')) +
        t('tr', '', t('td', '', 'Tr.') + t('td', '', 'x') + t('td', '', '&nbsp;')) +
        t('tr', '', t('td', 'colspan="2" class="left"', 'Nr. statii' + br + 'obligatorii') + t('td', '', '&nbsp;')) +
        t('tr', '', t('td', 'colspan="2" class="left"', 'Consum' + br + 'normat') + t('td', '', b(settings.consumption + '%'))) +
        t('tr', '', t('td', 'colspan="3" class="left top" style="height:36%"', calcBoxHtml)) +
        t('tr', '', t('td', '', '11') + t('td', 'colspan="2"', 'Date pt. plata' + br + 'personalului' + br + 'de bord')) +
        t('tr', '', t('td', 'rowspan="2"', 'soferi') + t('td', 'style="width:15%"', '1') + t('td', '', '&nbsp;')) +
        t('tr', '', t('td', '', '2') + t('td', '', '&nbsp;')) +
        t('tr', '', t('td', 'rowspan="2"', 'taxatori') + t('td', '', '1') + t('td', '', '&nbsp;')) +
        t('tr', '', t('td', '', '2') + t('td', '', '&nbsp;')) +
        t('tr', '', t('td', 'colspan="3" class="top"', 'Verificat:' + br + 'Numele impegatului')) +
        t('tr', '', t('td', 'colspan="3" class="left top" style="height:10%"', 'Semnatura:'))
      )
    );

    const versoClass = gIdx < dayGroups.length - 1 ? 'sheet' : 'sheet-last';
    return t('div', 'class="sheet"', t('table', '', t('tr', '', matca + corp))) +
      t('div', 'class="' + versoClass + '"', t('table', '', t('tr', '', vLeft + vRight)));
  }).join('');

  return t('html', '', t('head', '', metaHead + t('style', '', css)) + t('body', '', sheetsHtml));
}

# Genera test/mock.html a partir de test/mock_template.html (correr desde la carpeta de la extensión)
import json,random,html
M=json.load(open('test/materias_abc_mock.json'))
random.seed(4)
years=list(range(1990,2027)); vals=list(range(1,len(years)+1)); random.shuffle(vals)
ano_opts='<option value="">--</option>'+''.join(f'<option value="{v}">{y}</option>' for y,v in sorted(zip(years,vals),reverse=True))
# valores/textos exactos relevados en el ABC real
meses=[(119,'DIC.'),(358,'ENERO'),(359,'FEB.'),(360,'MAR.'),(361,'ABR.'),(362,'MAYO'),(363,'JUN.'),(364,'JUL.'),(365,'AGOS.'),(366,'SEPT.'),(367,'OCT.'),(368,'NOV.')]
mes_opts='<option value="">--</option>'+''.join(f'<option value="{v}">{t}</option>' for v,t in meses)
cond_opts=''.join(f'<option value="{v}">{t}</option>' for v,t in [(118,'REGULAR'),(507,'EQUIVALENCIA'),(578,'LIBRE'),(1596,'PPI'),(1597,'EXCEPTUADO'),(1603,'CORRESPONDENCIA')])
heads={1:"1- AÑO PRIMERO (1) - CICLO UNICO",2:"2- AÑO SEGUNDO (2) - CICLO UNICO",3:"3- AÑO TERCERO (3) - CICLO UNICO"}
def sel(opts,want):
    return opts.replace(f'>{want}<',f' selected>{want}<',1) if want else opts
def fila(mid,j,n,loaded=None):
    """loaded: None (vacía) o (tipo, valor, cond, mes, ano, estab) -> fila ya cargada y bloqueada"""
    dis=' disabled' if loaded else ''
    chk=val=tval=''; est='ESTE ESTABLECIMIENTO'; tstyle=' style="display:none"'; dstyle=''
    co,mo,ao=cond_opts,mes_opts,ano_opts
    if loaded:
        tipo,v,c,me,an,es=loaded
        if tipo=='texto': chk=' checked'; tval=f' value="{v}"'; tstyle=''; dstyle=' style="display:none"'
        else: val=f' value="{v}"'
        co,mo,ao,est=sel(cond_opts,c),sel(mes_opts,me),sel(ano_opts,an),es
    return (f'<tr class="{"par" if j%2 else "impar"}">\n<td class="orden">{j+1}</td><td class="materia">{html.escape(n)}</td>\n'
            f'<td>Textual <input type="checkbox" id="checkTextual{mid}" name="checkTextual{mid}"{chk}{dis} onclick="toggleTextual({mid})">\n'
            f'<input type="text" id="nuevoTextual{mid}" name="nuevoTextual{mid}"{tstyle}{tval}{dis}>\n'
            f'<input type="text" id="nuevoDecimal{mid}" name="nuevoDecimal{mid}" class="decimal"{dstyle}{val}{dis}>\n'
            f'<input type="hidden" id="inputCalificacion{mid}" name="inputCalificacion{mid}">\n'
            f'<span id="errorMessage{mid}" style="display:none"></span></td>\n'
            f'<td><select id="inputCondicion{mid}" name="inputCondicion{mid}"{dis}>{co}</select></td>\n'
            f'<td><select id="inputMes{mid}" name="inputMes{mid}"{dis}>{mo}</select></td>\n'
            f'<td><select id="inputAno{mid}" name="inputAno{mid}"{dis}>{ao}</select></td>\n'
            f'<td><input type="text" id="inputEstablecimiento{mid}" name="inputEstablecimiento{mid}" value="{html.escape(est)}" maxlength="20"{dis}></td></tr>')
BOTONES=('<button type="button" id="nuevaNota" onclick="window.__clicks.push(\'nuevaNota\')">NUEVA NOTA</button>\n'
 '<input type="submit" id="guardarNotas" value="Guardar" onclick="window.__clicks.push(\'guardarNotas\')">\n'
 '<button type="button" id="enviar" onclick="window.__clicks.push(\'enviar\')">Enviar</button>\n'
 '<button type="button" id="anular" onclick="window.__clicks.push(\'anular\')">Anular</button>')
def pantalla(ape,nom,titulo,grupos,ids,loaded,obs=False):
    rows=[]; k=0
    for an,lst in grupos:
        rows.append(f'<tr class="grupo"><td colspan="7"><b>{heads[an]}</b></td></tr>')
        for j,n in enumerate(lst):
            rows.append(fila(ids[k],j,n,loaded.get((an,n)))); k+=1
    tabs='<ul class="tabs"><li>Notas</li><li>Título</li>'+('<li>Observaciones de confección</li>' if obs else '')+'</ul>'
    obsdiv='<div id="tabObservaciones" style="display:none"><table><tr><td>Observación</td><td><textarea id="observacionConfeccion"></textarea></td></tr></table></div>' if obs else ''
    return (f'<div id="datosAlumno"><table><tr><td>Apellidos:</td><td>{ape}</td></tr><tr><td>Nombre:</td><td>{nom}</td></tr>\n'
            f'<tr><td>Título y orientación:</td><td>{html.escape(titulo)}</td></tr><tr><td>Estado del título:</td><td>En carga</td></tr></table></div>{tabs}\n'
            '<form id="abmAlumnoTituloForm" name="abmAlumnoTituloForm" action="javascript:void(0)">\n'
            '<table id="table_materias"><thead><tr><th>ORDEN</th><th>MATERIA</th><th>NOTA</th><th>CONDICIÓN</th><th>MES</th><th>AÑO</th><th>ESTABLECIMIENTO</th></tr></thead>\n'
            f'<tbody>{"".join(rows)}</tbody></table>{BOTONES}</form>{obsdiv}')
# FINES 2: la primera fila ya cargada (10.00)
f2_ids=[88100+7*(i+1) for i in range(30)]
notas_html=pantalla('RODRIGUEZ','MARCOS ESTEBAN','BACHILLER (FINES 2) - ORIENTACIÓN: ORIENTADO EN CIENCIAS SOCIALES',
    [(1,M['A1']),(2,M['A2']),(3,M['A3'])],f2_ids,{(1,'LENGUA Y LITERATURA'):('num','10.00','REGULAR','JUL.','2023','ESTE ESTABLECIMIENTO')})
# DEJAyAM: ids desde 206779 con saltos irregulares; 3 primeras de M1 ya cargadas como equivalencia (como en la captura real)
dj_ids=[]; x=206779
for i in range(62): dj_ids.append(x); x+= 1 if i%3 else 4
EQ=('texto','APROBADO','EQUIVALENCIA','DIC.','2022','DISP. N°21/22')
notas_dj=pantalla('GARCIA','ANA SOFIA','01 - DEJAyAM - BACHILLER EN CIENCIAS SOCIALES.',
    [(1,M['DJ']['1']),(2,M['DJ']['2']),(3,M['DJ']['3'])],dj_ids,
    {(1,'M1 - CIENCIAS SOCIALES 1'):EQ,(1,'M1 - PRÁCTICAS DEL LENGUAJE 1'):EQ,(1,'M1 - BIOLOGÍA Y AMBIENTE'):EQ},obs=True)
# FINES 2 Gestión y Administración (724): ids reales relevados; año 1 ya cargado como equivalencia (captura)
G=M['G']
g_ids=[]; g_groups=[]
for an in ('1','2','3'):
    g_groups.append((int(an), [x['nombre'] for x in G[an]]))
    g_ids.extend(x['id'] for x in G[an])
EQG=('texto','APROBADO','EQUIVALENCIA','MAR.','2023','DISP. N° 21/22')
notas_g=pantalla('MARTINEZ','SOFIA VALENTINA','BACHILLER (FINES 2) - ORIENTACIÓN: ORIENTADO EN GESTIÓN Y ADMINISTRACIÓN',
    g_groups, g_ids, {(1,n):EQG for n in g_groups[0][1]}, obs=True)
prov=["BUENOS AIRES","CABA","CATAMARCA","CHACO","CHUBUT","CÓRDOBA","CORRIENTES","ENTRE RÍOS","FORMOSA","JUJUY","LA PAMPA","LA RIOJA","MENDOZA","MISIONES","NEUQUÉN","RÍO NEGRO","SALTA","SAN JUAN","SAN LUIS","SANTA CRUZ","SANTA FE","SANTIAGO DEL ESTERO","TIERRA DEL FUEGO","TUCUMÁN"]
prov_opts='<option value="">Seleccione...</option>'+''.join(f'<option value="{i+1}">{p}</option>' for i,p in enumerate(prov))
# valores reales relevados; los textos "(texto no relevado)" son de relleno
planes=[(1156,'014 Sec. Estatal Bachiller Ciencias Naturales, Salud y Ambiente'),(55,'022 Bachiller Especializado en Promoción Social'),
        (2774,'115 Bachiller Especializado en Salud y Medio Ambiente'),(3488,'PLAN 3488 (texto no relevado)'),(3495,'PLAN 3495 (texto no relevado)'),
        (4082,'PLAN 4082 (texto no relevado)'),(3503,'PLAN 3503 (texto no relevado)'),(3486,'PLAN 3486 (texto no relevado)'),
        (3515,'PLAN 3515 (texto no relevado)'),(4085,'PLAN 4085 (texto no relevado)'),
        (723,'BACHILLER (FINES 2) ORIENTADO EN CIENCIAS SOCIALES - RESOLUCIÓN N° 6.321/95'),
        (724,'BACHILLER (FINES 2) ORIENTADO EN GESTIÓN Y ADMINISTRACIÓN - RESOLUCIÓN N° 6.321/95'),(4057,'PLAN 4057 (texto no relevado)'),
        (4929,'02 - DEJAyAM - BACHILLER EN CIENCIAS NATURALES.'),(4878,'01 - DEJAyAM - BACHILLER EN CIENCIAS SOCIALES.')]
plan_opts='<option value="">Seleccione...</option>'+''.join(f'<option value="{v}">{html.escape(t)}</option>' for v,t in planes)
tipos=[(1,'DNI'),(2,'LE'),(3,'LC'),(4,'CI'),(7,'PAS'),(8,'ET'),(9,'DNI (E)')]
tipo_opts=''.join(f'<option value="{v}">{t}</option>' for v,t in tipos)
abm_html=f"""<div id="nuevoDialog" class="ui-dialog-content" title="Administracion del alumno">
<form id="abmAlumnoForm" name="abmAlumnoForm" method="post" action="abmAlumno.do">
<table><tr><td>Tipo y nº de documento*:</td><td><select id="idTipoDocumentoAbm" name="idTipoDocumento">{tipo_opts}</select>
<input type="text" id="documentoAbm" name="documento" maxlength="30"><button type="button" id="buscarAlumno">🔍</button><button type="button" id="resetearDni" onclick="window.__clicks.push('resetearDni')">↺</button></td></tr></table>
<div id="alumnoDatos" style="display:none"><div id="msgExistente"></div><table>
<tr><td>Plan de estudio*:</td><td><select id="idOfertaAbm" name="idOferta">{plan_opts}</select></td></tr>
<tr><td>Apellidos*:</td><td><input type="text" id="apellidoAbm" name="apellido" maxlength="40"></td></tr>
<tr><td>Nombre*:</td><td><input type="text" id="nombreAbm" name="nombre" maxlength="40"></td></tr>
<tr><td>Nacionalidad*:</td><td><select id="idNacionalidadAbm" name="idNacionalidad" onchange="cambioNacionalidad()"><option value="1">ARGENTINA</option><option value="0">OTRA</option></select></td></tr>
<tr><td>Sexo*:</td><td><select id="sexoAbm" name="sexo"><option value="F">F</option><option value="M">M</option><option value="X">X</option></select></td></tr>
<tr><td>Fecha de nacimiento*:</td><td><input type="text" id="fechaNacimientoAbm" name="fechaNacimiento" class="hasDatepicker"></td></tr>
<tr><td>Ciudad de nacimiento:</td><td><input type="text" id="ciudadNacimientoAbm" name="ciudadNacimiento" maxlength="40"></td></tr>
<tr><td>Provincia de nacimiento*:</td><td><select id="idProvinciaAbm" name="idProvincia">{prov_opts}</select>
<input type="text" id="provinciaNacimientoAbm" name="provinciaNacimiento" style="display:none"></td></tr>
</table>
<input type="button" id="aceptarAbmAlumno" value="Guardar" onclick="window.__clicks.push('aceptarAbmAlumno')">
</div></form></div>"""
page=open('test/mock_template.html').read().replace('%%ABM%%',json.dumps(abm_html)).replace('%%NOTAS%%',json.dumps(notas_html)).replace('%%NOTASDJ%%',json.dumps(notas_dj)).replace('%%NOTASG%%',json.dumps(notas_g))
open('test/mock.html','w').write(page)

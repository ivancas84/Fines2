# Genera los JSON de ejemplo y las listas de materias del mock (correr desde la carpeta de la extensión)
import json
SMALL={'y','de','la','en','e','del'}
def title(s): return ' '.join(w.lower() if w.lower() in SMALL else w.capitalize() for w in s.lower().split())
ALUMNO_F2={"tipo_documento":"DNI","dni":"40123456","apellido":"GÓMEZ","nombre":"LUCÍA BELÉN","sexo":"F","fecha_nacimiento":"1998-03-21","nacionalidad":"ARGENTINA","ciudad_nacimiento":"LA PLATA","provincia_nacimiento":"BUENOS AIRES"}

# ---------------------------------------------------------------- FINES 2 (723)
PLAN_F2={"nombre":"BACHILLER (FINES 2) ORIENTADO EN CIENCIAS SOCIALES - RESOLUCIÓN N° 6.321/95","codigo_abc":"723"}
A1=["LENGUA Y LITERATURA","INGLÉS","MATEMÁTICA","HISTORIA Y GEOGRAFÍA","EDUCACIÓN CÍVICA","BIOLOGÍA","INFORMÁTICA","SOCIOLOGÍA","PSICOLOGÍA","ECONOMÍA SOCIAL"]
A2=["LENGUA Y LITERATURA","INGLÉS","MATEMÁTICA","HISTORIA Y GEOGRAFÍA","FÍSICA","INFORMÁTICA","CIENCIAS POLÍTICAS","METODOLOGÍA DE LA INVESTIGACIÓN","POLÍTICAS PÚBLICAS Y DERECHOS HUMANOS","ESTADO Y POLÍTICAS PÚBLICAS"]
A3=["LENGUA Y LITERATURA","INGLÉS","MATEMÁTICA","PROBLEMÁTICA SOCIAL CONTEMPORÁNEA","QUÍMICA","INFORMÁTICA","FILOSOFÍA","COMUNICACIÓN Y MEDIOS","ESTADO Y NUEVOS MOVIMIENTOS SOCIALES","DISEÑO Y DESARROLLO DE PROYECTOS"]
YEARS={1:(A1,2023),2:(A2,2024),3:(A3,2025)}
MESES=[7,12,3,8,9,11,7,12,6,1]
notas=[8,7,9,6,10,7,8,9,6,7,8,8,9,7,10,6,7,8,9,7,9,8,6,10,7,8,9,7.5,8,6]
base=[];k=0
for an,(lst,yr) in YEARS.items():
    for j,n in enumerate(lst):
        base.append({"id_planfines":f"pf-{an}{j+1:02d}","anio":an,"nombre":title(n),"calificacion":notas[k],"condicion":"REGULAR","mes":MESES[j],"anio_aprobacion":yr}); k+=1
json.dump({"version":1,"alumno":ALUMNO_F2,"plan":PLAN_F2,"materias":base},open('ejemplo.json','w'),ensure_ascii=False,indent=2)
REN={"Lengua y Literatura":"Lengua y Lit.","Inglés":"Ingles","Matemática":"Matematica","Historia y Geografía":"Historia - Geografia",
 "Educación Cívica":"Educacion Civica","Economía Social":"Economia Social y Desarrollo","Informática":"Informatica","Biología":"Biologia",
 "Sociología":"Sociologia","Psicología":"Psicologia","Física":"Fisica","Ciencias Políticas":"Ciencia Politica",
 "Metodología de la Investigación":"Metodologia de la Inv.","Políticas Públicas y Derechos Humanos":"Politicas Publicas y DDHH",
 "Estado y Políticas Públicas":"Estado y Politicas Publicas","Problemática Social Contemporánea":"Problematica Social Contemp.",
 "Química":"Quimica","Filosofía":"Filosofia","Comunicación y Medios":"Comunicacion y Medios",
 "Estado y Nuevos Movimientos Sociales":"Estado y Nuevos Mov. Sociales","Diseño y Desarrollo de Proyectos":"Diseño de Proyectos"}
ROM={1:"I",2:"II",3:"III"}
v=[]
for m in base:
    m=dict(m); n=REN.get(m["nombre"],m["nombre"])
    if n in ("Matematica","Ingles","Lengua y Lit.","Informatica"): n=f"{n} {ROM[m['anio']]}"
    m["nombre"]=n; v.append(m)
v[3]["calificacion"]=3
v=[m for m in v if m["nombre"]!="Estado y Nuevos Mov. Sociales"]
v.append({"id_planfines":"pf-x01","anio":2,"nombre":"Taller de Ajedrez","calificacion":9,"condicion":"REGULAR","mes":12,"anio_aprobacion":2024})
json.dump({"version":1,"alumno":{"tipo_documento":"DNI","dni":"38765432","apellido":"Pérez","nombre":"Juan Carlos","sexo":"m","fecha_nacimiento":"1995-02-30","nacionalidad":"ARGENTINA","ciudad_nacimiento":"","provincia_nacimiento":"Capital Federal"},
 "plan":{"nombre":"Bachiller FinEs 2 orientado en Ciencias Sociales"},"materias":v},open('ejemplo_nombres_distintos.json','w'),ensure_ascii=False,indent=2)

# ---------------------------------------------------------------- DEJAyAM (4878)
PLAN_DJ={"nombre":"01 - DEJAyAM - BACHILLER EN CIENCIAS SOCIALES. RESOLUCIÓN Nº2993/22 - 3463/22","codigo_abc":"4878"}
DJ={1:["M1 - CIENCIAS SOCIALES 1","M1 - PRÁCTICAS DEL LENGUAJE 1","M1 - BIOLOGÍA Y AMBIENTE","M1 - MATEMÁTICA 1","M1 - LENGUA ADICIONAL 1","M1 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 1","M1 - EDUCACIÓN FÍSICA 1","M1 - EDUCACIÓN ARTÍSTICA 1","M1 - SOCIOLOGÍA 1","M1 - PSICOLOGÍA DEL DESARROLLO",
       "M2 - CIENCIAS SOCIALES 2","M2 - PRÁCTICAS DEL LENGUAJE 2","M2 - BIOLOGÍA Y SALUD","M2 - MATEMÁTICA 2","M2 - LENGUA ADICIONAL 2","M2 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 2","M2 - EDUCACIÓN FÍSICA 2","M2 - EDUCACIÓN ARTÍSTICA 2","M2 - SOCIOLOGÍA 2","M2 - PSICOLOGÍA SOCIAL E INSTITUCIONAL"],
    2:["M3 - CIENCIAS SOCIALES 3","M3 - PRÁCTICAS DEL LENGUAJE 3","M3 - FÍSICA Y FENÓMENOS NATURALES","M3 - MATEMÁTICA 3","M3 - LENGUA ADICIONAL 3","M3 - CIUDADANÍA, SOCIEDAD Y CULTURA","M3 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 3","M3 - EDUCACIÓN FÍSICA 3","M3 - EDUCACIÓN ARTÍSTICA 3","M3 - DERECHOS HUMANOS 1","M3 - METODOLOGÍA DE LA INVESTIGACIÓN 1",
       "M4 - CIENCIAS SOCIALES 4","M4 - PRÁCTICAS DEL LENGUAJE 4","M4 - FÍSICA Y PROCESOS PRODUCTIVOS","M4 - MATEMÁTICA 4","M4 - LENGUA ADICIONAL 4","M4 - RELACIONES LABORALES Y ORIENTACIÓN PROFESIONAL","M4 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 4","M4 - EDUCACIÓN FÍSICA 4","M4 - EDUCACIÓN ARTÍSTICA 4","M4 - DERECHOS HUMANOS 2","M4 - METODOLOGÍA DE LA INVESTIGACIÓN 2"],
    3:["M5 - PROBLEMÁTICA SOCIAL ARGENTINA 1","M5 - PRÁCTICAS DEL LENGUAJE 5","M5 - QUÍMICA Y TECNOLOGÍAS","M5 - MATEMÁTICA 5","M5 - LENGUA ADICIONAL 5","M5 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 5","M5 - EDUCACIÓN FÍSICA 5","M5 - EDUCACIÓN ARTÍSTICA 5","M5 - FILOSOFÍA 1","M5 - COMUNICACIÓN Y CULTURA 1",
       "M6 - PROBLEMÁTICA SOCIAL ARGENTINA 2","M6 - PRÁCTICAS DEL LENGUAJE 6","M6 - QUÍMICA Y SOCIEDAD","M6 - MATEMÁTICA 6","M6 - LENGUA ADICIONAL 6","M6 - TECNOLOGÍA Y PRÁCTICAS DIGITALES 6","M6 - EDUCACIÓN FÍSICA 6","M6 - EDUCACIÓN ARTÍSTICA 6","M6 - FILOSOFÍA 2","M6 - COMUNICACIÓN Y CULTURA 2"]}
assert sum(len(x) for x in DJ.values())==62
NUMS=[7,8,9,6,10,7.5,8,6,9,7,8,10,6,7,9,8,7,6.5,9,8]
dj=[];k=0
for an,lst in DJ.items():
    for j,n in enumerate(lst):
        mod=int(n[1])
        m={"id_planfines":f"dj-{mod}{j+1:02d}","anio":an,"modulo":mod,"nombre":n}
        if mod<=3:   # equivalencias (como en la captura real): textual APROBADO + disposición
            m.update({"calificacion":"APROBADO","condicion":"EQUIVALENCIA","mes":12,"anio_aprobacion":2022,"establecimiento":"DISP. N°21/22"})
        else:
            m.update({"calificacion":NUMS[k%len(NUMS)],"condicion":"REGULAR","mes":[7,12][k%2],"anio_aprobacion":2023 if mod==4 else 2024}); k+=1
        dj.append(m)
ALUMNO_DJ={"tipo_documento":"DNI","dni":"41234567","apellido":"GARCÍA","nombre":"ANA SOFÍA","sexo":"F","fecha_nacimiento":"1999-08-14","nacionalidad":"ARGENTINA","ciudad_nacimiento":"BERAZATEGUI","provincia_nacimiento":"BUENOS AIRES"}
json.dump({"version":1,"alumno":ALUMNO_DJ,"plan":PLAN_DJ,"materias":dj},open('ejemplo_dejayam.json','w'),ensure_ascii=False,indent=2)

# variante con nombres "de planfines": cada entrada -> (nombre, usa modulo?, usa anio?)
def var_name(abc):
    mod=int(abc[1]); body=abc[5:]
    import re
    mnum=re.search(r' (\d)$',body); num=mnum.group(1) if mnum else None
    b=re.sub(r' \d$','',body)
    R={"CIENCIAS SOCIALES":"Cs. Sociales {n}","PRÁCTICAS DEL LENGUAJE":"Lengua {n}","MATEMÁTICA":None,"LENGUA ADICIONAL":"Inglés {n}",
       "TECNOLOGÍA Y PRÁCTICAS DIGITALES":"TIC {n}" if mod%2 else "Informática {n}","EDUCACIÓN FÍSICA":"Ed. Física {n}",
       "EDUCACIÓN ARTÍSTICA":"Arte {n}" if mod%2 else "Ed. Artística {n}","SOCIOLOGÍA":"Sociologia {n}","DERECHOS HUMANOS":"DDHH {n}",
       "METODOLOGÍA DE LA INVESTIGACIÓN":"Metodologia de la Investigacion {n}","PROBLEMÁTICA SOCIAL ARGENTINA":"Problemática Social Argentina {n}",
       "FILOSOFÍA":"Filosofia {n}","COMUNICACIÓN Y CULTURA":"Comunicación y Cultura {n}",
       "BIOLOGÍA Y AMBIENTE":"Biología 1","BIOLOGÍA Y SALUD":"Biologia y Salud","PSICOLOGÍA DEL DESARROLLO":"Psicologia del Desarrollo",
       "PSICOLOGÍA SOCIAL E INSTITUCIONAL":"Psicología Social","FÍSICA Y FENÓMENOS NATURALES":"Física y Fenómenos Naturales",
       "FÍSICA Y PROCESOS PRODUCTIVOS":"Fisica y Procesos Productivos","CIUDADANÍA, SOCIEDAD Y CULTURA":"Ciudadania",
       "RELACIONES LABORALES Y ORIENTACIÓN PROFESIONAL":"Relaciones Laborales","QUÍMICA Y TECNOLOGÍAS":"Quimica y Tecnologias","QUÍMICA Y SOCIEDAD":"Química y Sociedad"}
    if b=="MATEMÁTICA":
        return {1:"Matemática 1",2:"Matemática M2",3:"M3 Matemática",4:"Matematica IV",5:"Matemática 5",6:"Mat. 6"}[mod]
    return R[b].format(n=num)
djv=[];exp=[]
for i,m in enumerate(dj):
    m=dict(m); abc=m["nombre"]; m["nombre"]=var_name(abc)
    mod=m["modulo"]
    if mod in (2,5): m.pop("anio")          # año deducido del módulo
    if mod in (1,3,6): m.pop("modulo")      # sin módulo: se usa año + número
    if isinstance(m["calificacion"],float): m["calificacion"]=str(m["calificacion"]).replace('.',',')   # "7,5"
    djv.append(m); exp.append(abc)
# problemas a propósito
iM6=[i for i,a in enumerate(exp) if a=="M6 - MATEMÁTICA 6"][0]
djv[iM6].update({"nombre":"Matemática 5","modulo":6}); djv[iM6].pop("anio",None); exp[iM6]=None   # número ≠ módulo: nunca automática
iF=[i for i,a in enumerate(exp) if a=="M5 - FILOSOFÍA 1"][0]; djv[iF]["establecimiento"]="DISPOSICIÓN N° 21/2022 DIEGEP"  # > 20
iT=[i for i,a in enumerate(exp) if a=="M2 - SOCIOLOGÍA 2"][0]; djv[iT]["calificacion"]="MUY BUENO"                           # textual desconocido
json.dump({"version":1,"alumno":ALUMNO_DJ,"plan":{"nombre":"DEJAyAM - Bachiller en Ciencias Sociales"},"materias":djv},open('ejemplo_dejayam_nombres_distintos.json','w'),ensure_ascii=False,indent=2)
json.dump(exp,open('test/esperado_dejayam.json','w'),ensure_ascii=False,indent=1)
# ---------------------------------------------------------------- FINES 2 Gestión y Administración (724)
PLAN_G={"nombre":"BACHILLER (FINES 2) ORIENTADO EN GESTIÓN Y ADMINISTRACIÓN RESOLUCIÓN N° 6.321/95","codigo_abc":"724"}
G={1:[("LENGUA Y LITERATURA",26751),("INGLÉS",26731),("MATEMÁTICA",26746),("HISTORIA Y GEOGRAFÍA",26735),("EDUCACIÓN CÍVICA",26737),
      ("BIOLOGÍA",26736),("INFORMÁTICA",26754),("CONTABILIDAD",26997),("ORGANIZACIÓN Y ADMINISTRACIÓN DE EMPRESAS",26999),("ECONOMÍA APLICADA I",26998)],
   2:[("LENGUA Y LITERATURA",26742),("INGLÉS",26741),("MATEMÁTICA",26752),("HISTORIA Y GEOGRAFÍA",26749),("FÍSICA",26738),
      ("INFORMÁTICA",26732),("DERECHO",26753),("ADMINISTRACIÓN DE PERSONAL",26733),("PLANIFICACIÓN Y GESTIÓN DE EMPRENDIMIENTOS",26762),("ECONOMÍA APLICADA II",26763)],
   3:[("LENGUA Y LITERATURA",26745),("INGLÉS",26734),("MATEMÁTICA",26744),("PROBLEMÁTICA SOCIAL CONTEMPORANEA",26739),("QUÍMICA",26740),
      ("INFORMÁTICA",26743),("LEGISLACIÓN IMPOSITIVA",26748),("ECONOMÍA",26747),("SISTEMA DE INFORMACIÓN CONTABLE",26765),("PRÁCTICA CONTABLE LABORAL E IMPOSITIVA",26764)]}
assert sum(len(v) for v in G.values())==30
# notas ilustrativas (año 1 equivalencias como en la captura; 2° y 3° decimales)
G2N=[9,9,8,9,8,8,8,7,8,7]
G3N=[10,10,8,9,8,9,7,9,7,7]
gmats=[]
for an,lst in G.items():
    for j,(n,cid) in enumerate(lst):
        m={"id_planfines":f"g-{an}{j+1:02d}","anio":an,"nombre":n,"codigo_abc":str(cid)}
        if an==1:
            m.update({"calificacion":"APROBADO","condicion":"EQUIVALENCIA","mes":3,"anio_aprobacion":2023,"establecimiento":"DISP. N° 21/22"})
        elif an==2:
            m.update({"calificacion":G2N[j],"condicion":"REGULAR","mes":7 if j%2==0 else 12,"anio_aprobacion":2023})
        else:
            m.update({"calificacion":G3N[j],"condicion":"REGULAR","mes":7 if j%2==0 else 12,"anio_aprobacion":2024})
        gmats.append(m)
ALUMNO_G={"tipo_documento":"DNI","dni":"39876543","apellido":"MARTÍNEZ","nombre":"SOFÍA VALENTINA","sexo":"F","fecha_nacimiento":"1997-11-08","nacionalidad":"ARGENTINA","ciudad_nacimiento":"QUILMES","provincia_nacimiento":"BUENOS AIRES"}
json.dump({"version":1,"alumno":ALUMNO_G,"plan":PLAN_G,"materias":gmats},open('ejemplo_fines2_gestion.json','w'),ensure_ascii=False,indent=2)
GREN={"LENGUA Y LITERATURA":"Lengua y Lit.","INGLÉS":"Ingles","MATEMÁTICA":"Matematica","HISTORIA Y GEOGRAFÍA":"Historia y Geografia",
 "EDUCACIÓN CÍVICA":"Educacion Civica","BIOLOGÍA":"Biologia","INFORMÁTICA":"Informatica","CONTABILIDAD":"Contabilidad",
 "ORGANIZACIÓN Y ADMINISTRACIÓN DE EMPRESAS":"Org. y Adm. de Empresas","ECONOMÍA APLICADA I":"Economia Aplicada I",
 "FÍSICA":"Fisica","DERECHO":"Derecho","ADMINISTRACIÓN DE PERSONAL":"Adm. de Personal",
 "PLANIFICACIÓN Y GESTIÓN DE EMPRENDIMIENTOS":"Planif. y Gestion de Emprendimientos","ECONOMÍA APLICADA II":"Economía Aplicada II",
 "PROBLEMÁTICA SOCIAL CONTEMPORANEA":"Problemática Social Contemporánea","QUÍMICA":"Quimica","LEGISLACIÓN IMPOSITIVA":"Leg. Impositiva",
 "ECONOMÍA":"Economia","SISTEMA DE INFORMACIÓN CONTABLE":"Sist. de Información Contable","PRÁCTICA CONTABLE LABORAL E IMPOSITIVA":"Practica Contable Laboral e Impositiva"}
gv=[]; gexp=[]
for m in gmats:
    m=dict(m); abc=m["nombre"]; m["nombre"]=GREN[abc]; m.pop("codigo_abc",None)
    gv.append(m); gexp.append(abc)
# problemas a propósito
iLen=[i for i,a in enumerate(gexp) if a=="LENGUA Y LITERATURA" and gv[i]["anio"]==2][0]
gv[iLen].pop("anio"); gexp[iLen]=None          # mismo nombre en 3 años: no asociar sola
iEco=[i for i,a in enumerate(gexp) if a=="ECONOMÍA APLICADA I"][0]
gv[iEco]["anio"]=2; gexp[iEco]=None            # I en 2° año (donde está la II): no asociar sola
iDer=[i for i,a in enumerate(gexp) if a=="DERECHO"][0]
del gv[iDer]; del gexp[iDer]                   # falta Derecho -> alerta ABC sin nota
json.dump({"version":1,"alumno":ALUMNO_G,"plan":{"nombre":"Bachiller FinEs 2 orientado en Gestión y Administración"},"materias":gv},
          open('ejemplo_fines2_gestion_nombres_distintos.json','w'),ensure_ascii=False,indent=2)
json.dump(gexp,open('test/esperado_fines2_gestion.json','w'),ensure_ascii=False,indent=1)
json.dump({"A1":A1,"A2":A2,"A3":A3,"DJ":{str(k):v for k,v in DJ.items()},
           "G":{str(an):[{"nombre":n,"id":cid} for n,cid in lst] for an,lst in G.items()}},
          open('test/materias_abc_mock.json','w'),ensure_ascii=False)

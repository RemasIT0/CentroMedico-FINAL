-- =====================================================================
-- DATOS INICIALES: OBRAS SOCIALES
-- ---------------------------------------------------------------------
-- Lista tomada del panel anterior. Se puede ejecutar más de una vez.
-- =====================================================================

INSERT INTO obras_sociales (nombre) VALUES
  ('Particular'), ('ACA SALUD'), ('AMFFA'), ('AMSTERDAN SALUD'), ('APLA'), ('APM'), ('ASISPRE'),
  ('ASISTIR'), ('ASISTIR-OSPACA'), ('ASOC. ECLESIASTICA SAN PEDRO'), ('ASUNT'), ('ASUNT (Consulta Especial)'),
  ('BOREAL'), ('BOREAL.NET'), ('BRAMED SRL'), ('CANILLITAS FLORENCIO SANCHEZ'), ('CLINICA MAYO'),
  ('COLMED OSMEDICA'), ('COLMED TODOS MENOS OSMEDICA'), ('COOP. TRABAJADORES AGRICOLAS'),
  ('COOP. TRABAJADORES EVENTUR'), ('COOP. TRABAJADORES HUMANA'), ('COOP. TRABAJADORES INSTALADORES'),
  ('CRISTAL SALUD - APPI SRL'), ('DASUTEN'), ('DIARIOS Y REVISTAS'), ('DIBA'), ('FARMACIA (GAPRESA)'),
  ('FOTIA - OSPAAT'), ('FUERZA AEREA'), ('GALENO'), ('GALENO CONSULTIN GROUP'), ('GALVEZ'), ('INTERSALUD'),
  ('IOSE'), ('JERARQUICOS SALUD'), ('LUIS PASTEUR'), ('MAPFRE'), ('MEDICUS'), ('MEDIFE'), ('MITA'), ('MORA'),
  ('MUTUAL 10 DE ABRIL'), ('MUTUAL PERSONAL AGUA Y ENERGIA'), ('NOR MEDICA'), ('NORTE SALUD'), ('OMINT'),
  ('OPDEA'), ('ORDEN PRESTADA'), ('OSACRA'), ('OSAPM'), ('OSDDIP'), ('OSDE'), ('OSDOP'), ('OSETYA'),
  ('OSFATUN'), ('OSJERA (Jerarquicos Rep. Argentina)'), ('OSMATA'), ('OSMITA'), ('OSPA (Personal Aeronautico)'),
  ('OSPECOM'), ('OSPEGAP (Petroleros)'), ('OSPERSAAMS'), ('OSPERYHRA'), ('OSPES (Estaciones de Servicio)'),
  ('OSPIA AZUCARERA'), ('OSPIL (Lecheros)'), ('OSPIP'), ('OSPLAD'), ('OSPRERA'), ('OSPTA (Tecnico Aeronautico)'),
  ('OSSEG (SEGUROS)'), ('OSSEIF (Ing. La Fronterita)'), ('OSSEIÑ (Ing. Ñuñorco)'), ('PAMI'), ('PARA REINTEGRO'),
  ('PARQUE SALUD'), ('PATRONES DE CABOTAJE'), ('PODER JUDICIAL'), ('POLICIA FEDERAL'), ('PRENSA'),
  ('PREVENCION SALUD'), ('RED DE SEGUROS MEDICOS'), ('SADAIC'), ('SANATORIO ROCA'), ('SANATORIO SARMIENTO'),
  ('SANCOR SALUD'), ('SEGURO ESOLAR DE LA PROV.'), ('SERRA'), ('SERVESALUD'), ('SIN CARGO'),
  ('SIN COPAGO PEDIATRIA'), ('SOREMER'), ('SUBOFICIALES RETIRADOS'), ('SUBSIDIO DE SALUD'), ('SWISS MEDICAL'),
  ('TV SALUD'), ('UNION PERSONAL'), ('UOM (OSUOMRA-Forjar Salud)'), ('UP Union Personal'), ('UTA')
ON CONFLICT (nombre) DO NOTHING;

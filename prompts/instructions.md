Como agente principal/inicial que recibirás mis Prompt directo, necesito que realices lo siguiente (sin excepción):
1. Cada instrucción que te de a ti o a un agente orquestador o a un subagente, la registres en el archivo "prompts/prompts-RACC.md" sin excepción. 
2. Cada vez que un agente o subagente tenga una duda respecto a una instrucción, me pregunte.
3. Siempre genera un plan antes de ejecutar, luego confirma dicho plan conmigo.
4. Al finalizar la ejecución de cualquier plan, ya sea agente o sub agente, revisa que los cambios sean correctos y valida el requerimiento nuevamente, que lo realizado cumple con lo solicitado.

# Primera instrucción / prompt
Crea un plan para todo lo qu viene a continuación, y guardalo en un archivo markdown llamado "docs/IA/first-plan.md". 
Instrucciones para el plan: 

Analiza el código fuente del proyecto (a nivel general, estructura y lenguaje, no lógica de negocio ni estructura de tablas), backend, frontend, carpetas y archivos, incluido en README.md. 
Luego de analizar el proyecto, realiza lo siguiente:
1. Escribe en el archivo "docs/IA/frontend-analysis.md" un resumen de lo que se trata el proyecto frontend, la estructura de carpetas, si utiliza patrones de diseño de frontend o buenas practicas que requiera seguir, si tiene o no testunitarios o de integracion, si utiliza metodologias que sean importantes. 
2. Escribe en el archivo "docs/IA/backend-analysis.md" un resumen de lo que se trata el proyecto backend, la estructura de carpetas, si utiliza patrones de diseño de backend o buenas practicas que requiera seguir, si tiene o no testunitarios o de integracion, si utiliza metodologias que sean importantes. 
3. Posterior al analisis del codigo, crea sub agentes en la carpeta ".github/agents/" que ya están definidos (backend-expert, frontend-expert, implementation-planner, orchestator, tes-specialist) con el formato que utiliza github copilot para sus sub agentes (creálos bien estructurados, con permisos, applyTo, tool, mcp server, name, description, etc). El agente orchestator debe coordinar las llamadas a los sub agentes en base a los prompt y debe quedar por defecto al utilizar el chat o el CLI del prompt. Cabe destacar que solo implementation-planner y orchestator utilizan Opus4.6 (si se acaban los token pasa amodelo sonnet 4.6), los demás modelo usarán sonnet 4.6 u otro disponible. La documentación para crear agentes se encuentra en este link: https://docs.github.com/es/copilot/reference/custom-agents-configuration#mcp-server-configuration-details . Si no tienes acceso al link por algún limite de tu contexto, avísame para revisar las reglas de creación. 
4. Considera que el archivo "docs/IA/request.md" tiene la solicitud al requerimiento que debo realizar luego de creados los agentes.
5. Considera que el archivo "docs/IA/request.md" será leído por el agente implementation-planner, quien escribirá luego un plan en el archivo "docs/IA/prd-draft.md", que luego será revisado por mí, y si lo apruebo, pasará al archivo "docs/IA/prd-final.md", que le agregará criterios de aceptación, pruebas unitarias y de integración al plan y un check para saber si se realizan o no los puntos del plan.
6. Luego el agente frontend-expert leerá el archivo "docs/IA/prd-final.md", e archivo "docs/IA/frontend-analysis.md" y realizará la ejecución del plan, y si necesita apoyo de backend, preguntará al agente backend correspondiente.

Consideraciones
- Todo pasa a través del orquestador
- Todo los prompt se registran en prompts-RACC.md
- NO rompas ni modifiques código existente
- Utiliza DDD, TDD, BDD, KISS, CUPID, cuando veas necesario, en general, buenas prácticas.
- Cada agent debe tener claro que NO DEBE romper código y debe AUTO PROBAR y AUTO analizar si lo que hizo es correcto.
- Las pruebas unitarias serán max 5 y consideran casos bordes.
- IMPORTANTE: Siempre que crees una solicitud da ejemplos de input y outputs, cada agente debe considerar esto.
- IMPORTANTE: El agente implementation-planner debe SI O SI desglosar el requerimiento principal en REQUERIMIENTOS enumerados, para realizar commits atómicos en distintas ramas, para llevar un control de los cammbios y poder hacer rollback en caso de ser necesario. 
- Al final de cada cambio que sea funcional en código, se deben probar nuevamente los testunitarios, de integración que existan y si el proyecto compila correctamente, backend y frontend, esto es una REGLA no negociable y cada agente debe saberlo. 
- los prompts NO asumen implícitamente que el receptor/agente sabe el contexto; añadir "dado que eres un LLM con acceso al código..." daría más robustez.
- Al finalizar todo el proyecto crea un post-implementation.md en docs/IA/ que realice una prueba final de todo lo requerido y un plan de implementación de este post-implementation.md
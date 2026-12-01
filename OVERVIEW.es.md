Branch+ hace que los nuevos espacios de trabajo con worktree partan de la rama remota, y no de la rama que tenga activa tu checkout principal. Por defecto es `origin/main`. Si eliges otra rama remota en el selector de base de Nuevo espacio de trabajo, Branch+ la recuerda para ese proyecto y la usa la próxima vez. También añade una pantalla de ajustes para limpiar ramas locales que ya no sirven.

## Configuración

- Requiere Paseo 0.16.0 o posterior. Probado en 0.17.5 y 0.18.2.
- No hace falta configurar nada. Una vez instalado, funciona en Nuevo espacio de trabajo para todos los proyectos Git.
- Disponible en inglés, chino (simplificado), japonés, coreano, español, francés, portugués (Brasil), ruso y árabe.

## Base de los nuevos espacios de trabajo

- **Por defecto:** al abrir Nuevo espacio de trabajo con aislamiento por worktree, Branch+ pone como base la rama recordada del proyecto, o `origin/main` si no hay ninguna.
- **Recordar una elección:** si eliges una rama remota como `origin/dev` en el selector de base, se usa para ese espacio de trabajo y queda recordada para el proyecto. Volver a elegir `origin/main` la borra. La elección se guarda en cuanto la haces, aunque no llegues a crear el espacio de trabajo.
- **Manda tu elección:** si cambias la base antes de que Branch+ aplique la suya, se mantiene la tuya.
- **Se omite:** con aislamiento local, con bases de change request y en proyectos que no son repositorios Git.
- **Rama desaparecida:** si la rama recordada ya no existe en el remoto, Branch+ usa `origin/main` en su lugar.

## Bases recordadas

Una pestaña de ajustes con cada proyecto cuya base recordada no es `origin/main`, junto con la rama recordada. Puedes restablecer un proyecto, los seleccionados o todos (con confirmación). Un proyecto restablecido vuelve a partir de `origin/main`.

## Limpieza de ramas

Una pestaña de ajustes con las ramas locales de cada proyecto Git, en una tarjeta plegable por proyecto, con **Expandir todo** y **Contraer todo**.

- **Rama remota eliminada:** ramas cuyo upstream ya no existe, marcadas como **Fusionada en origin/main** o **No está en origin/main (quizá fusionada con squash)**.
- **Solo local (nunca subida):** ramas que nunca tuvieron upstream, marcadas como fusionadas en `origin/main` o con el número de commits que no están en `origin/main`.
- **No se puede eliminar:** ramas activas en algún worktree (incluido el checkout principal) o que siguen en un remoto. Se muestran atenuadas, con el motivo, y no se pueden seleccionar.
- Cada rama eliminable muestra el asunto y la fecha de su último commit.
- No hay nada preseleccionado. Selecciona ramas una a una, por proyecto o todas a la vez.
- Antes de borrar, una confirmación muestra todas las ramas seleccionadas. Branch+ vuelve a comprobar cada rama justo antes de borrarla, y el resultado indica las que se omitieron o fallaron.
- Solo se borran ramas locales (`git branch -D`). Las ramas remotas nunca se tocan.

## Command Center

Dos elementos, **Bases recordadas** y **Limpieza de ramas**, abren la pestaña de ajustes correspondiente. Aparecen en la sección `branch-plus`, que Paseo muestra cuando hay un host activo, por ejemplo dentro de un espacio de trabajo.

## Acceso a datos

- Lee los proyectos de tu host de Paseo y ejecuta Git en la carpeta de cada proyecto para listar ramas remotas y locales. Solo borra una rama local después de que lo confirmes.
- Las bases recordadas se guardan en los ajustes del plugin en el host de Paseo. Son por usuario y por host: las comparten tus dispositivos conectados a ese host, pero no otras personas ni otros hosts.
- No se conecta a ningún servicio fuera de Paseo y no hace fetch de los remotos por su cuenta.

## Límites

- **Las ramas remotas están tan al día como el último fetch.** Branch+ lee las ramas de seguimiento remoto que ya hay en el repositorio. Paseo hace fetch y prune de `origin` en segundo plano, así que una rama borrada en el remoto puede seguir usándose como base, o no aparecer aún como **Rama remota eliminada**, hasta el siguiente fetch.
- **Solo se recuerdan ramas remotas.** Si eliges una rama solo local, se usa para ese espacio de trabajo y un aviso indica que no se recordará.
- **Los repositorios sin `origin/main`** mantienen la base por defecto de Paseo, salvo que hayas elegido una rama remota para el proyecto. En la limpieza de ramas, ninguna de sus ramas aparece como fusionada.
- **La detección de fusiones** solo reconoce ramas fusionadas con un merge commit o por fast-forward. Las ramas fusionadas con squash o rebase aparecen como no encontradas en `origin/main`.
- **Espacios de trabajo archivados:** si borras la rama de un espacio de trabajo archivado de Paseo, ese espacio de trabajo ya no se podrá restaurar. La confirmación te lo recuerda.

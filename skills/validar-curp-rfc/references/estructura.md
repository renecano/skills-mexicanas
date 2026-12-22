# Estructura de la CURP y del RFC

## CURP (18 caracteres)

| Posición | Contenido |
| --- | --- |
| 1 a 4 | Letras de los apellidos y el nombre |
| 5 a 10 | Fecha de nacimiento, AAMMDD |
| 11 | Sexo: H, M o X (no binario) |
| 12 y 13 | Entidad de nacimiento; NE si fue en el extranjero |
| 14 a 16 | Consonantes internas de los apellidos y el nombre |
| 17 | Diferenciador: dígito para nacimientos hasta 1999, letra desde 2000 |
| 18 | Dígito verificador |

**Dígito verificador.** Cada uno de los primeros 17 caracteres tiene un valor: del 0 al 9 el suyo, y las letras de 10 a 36 en orden, con la Ñ entre N y O. Se multiplica cada valor por 18, 17, 16… hasta 2 y se suman. El dígito es `(10 − suma mod 10) mod 10`.

La clave de Ciudad de México sigue siendo DF.

## RFC (12 o 13 caracteres)

| Parte | Persona moral | Persona física |
| --- | --- | --- |
| Siglas | 3 caracteres | 4 caracteres |
| Fecha AAMMDD | Constitución | Nacimiento |
| Homoclave | 3 caracteres; el último es el dígito verificador | Igual |

**Dígito verificador.** Valores: 0 a 9, letras de la A a la N de 10 a 23, `&` 24, de la O a la Z de 25 a 36, espacio 37 y Ñ 38. El RFC de persona moral se completa con un espacio al inicio. Se multiplica por 13, 12, 11… hasta 2 y se suman. El dígito es `(11 − suma mod 11) mod 11`, y 10 se escribe A.

## Fuentes

- [Instructivo Normativo para la asignación de la CURP](https://dof.gob.mx/nota_detalle_popup.php?codigo=5526717), DOF
- [phpcfdi/rfc](https://github.com/phpcfdi/rfc), que documenta RFC emitidos con dígito verificador distinto
- [python-stdnum](https://github.com/arthurdejong/python-stdnum), usada para contrastar ambos algoritmos

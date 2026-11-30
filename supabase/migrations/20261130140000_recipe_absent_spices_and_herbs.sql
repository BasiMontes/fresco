-- FRESCO-1326 / QAFRESCO-38, second pass (owner approved the texts on 2026-11-30): five more descriptions that
-- promised spices or herbs the recipe does not list. Each row changes only while it still holds the old value.

update public.recipes as r
set descripcion_corta = v.new_value
from (
  values
    ('0aff1ed8-54c1-4def-a56f-c60f84ae5e50', 'Muesli con leche y especias.', 'Granola con leche y frutos rojos.'),
    ('d2ce987f-8180-490b-b74f-49ff4d5e4bd1', 'Alubias con verduras y especias.', 'Alubias con zanahoria y puerro.'),
    ('d4c3e7c4-aa56-457e-9a6e-c18b9252f253', 'Calamares a la plancha con hierbas frescas.', 'Calamares a la plancha con pimiento.'),
    ('e994c27d-225a-4ef5-b4fe-886236d26e8d', 'Bacalao con tomate y especias.', 'Bacalao en salsa de tomate y cebolla.'),
    ('ead3a62f-2583-4b12-b83d-daa5cc790777', 'Rape al papillote con limón y hierbas, cocinado al horno.', 'Rape al papillote con limón y aceite de oliva, cocinado al horno.')
) as v (id, old_value, new_value)
where r.id = v.id::uuid and r.descripcion_corta = v.old_value;

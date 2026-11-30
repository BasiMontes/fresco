-- FRESCO-1330 (owner approved the texts on 2026-11-30): four coconut bowl descriptions read "Boles de coco y con".
-- The extra word goes and the rest of each sentence stays. Each row changes only while it still holds the old value.

update public.recipes as r
set descripcion_corta = v.new_value
from (
  values
    ('6e094d24-d2d1-4406-a00f-d25a67316547', 'Boles de coco y con semillas de girasol y limón, apta vegana, sin gluten, sin lácteos y keto.', 'Boles de coco con semillas de girasol y limón, apta vegana, sin gluten, sin lácteos y keto.'),
    ('8bef735f-cb28-4329-9b51-4abca7767b3f', 'Boles de coco y con semillas de girasol, lima y cilantro, apta vegana, sin gluten, sin lácteos y keto.', 'Boles de coco con semillas de girasol, lima y cilantro, apta vegana, sin gluten, sin lácteos y keto.'),
    ('917a6a86-88e9-4c4e-baa5-22f0f5a1c1f5', 'Boles de coco y con semillas de girasol y jengibre, apta vegana, sin gluten, sin lácteos y keto.', 'Boles de coco con semillas de girasol y jengibre, apta vegana, sin gluten, sin lácteos y keto.'),
    ('fdc091b2-5f49-42c3-aee0-bc0cb2bc7c4c', 'Boles de coco y con semillas de girasol y semillas de lino, apta vegana, sin gluten, sin lácteos y keto.', 'Boles de coco con semillas de girasol y semillas de lino, apta vegana, sin gluten, sin lácteos y keto.')
) as v (id, old_value, new_value)
where r.id = v.id::uuid and r.descripcion_corta = v.old_value;

<div class="page-header">
    <div>
        <a class="small" href="<?= e(url('/herramientas')) ?>">&larr; Volver a herramientas</a>
        <h1 class="mt-2">Libro y folio</h1>
        <p class="text-secondary mb-0">El número que se guarda es el último ya usado, no el próximo.</p>
    </div>
</div>

<?php if (!empty($notice)) : ?>
    <div class="alert alert-success"><?= e($notice) ?></div>
<?php endif; ?>
<?php if (!empty($error)) : ?>
    <div class="alert alert-danger"><?= e($error) ?></div>
<?php endif; ?>

<section class="panel">
    <form method="post" action="<?= e(url('/herramientas/libro-folio')) ?>">
        <?= $csrf->field() ?>
        <div class="form-grid">
            <label class="form-label">Último libro
                <input class="form-control" name="ultimo_libro" inputmode="numeric" required value="<?= e((string) $ultimoLibro) ?>">
            </label>
            <label class="form-label">Último folio
                <input class="form-control" name="ultimo_folio" inputmode="numeric" min="1" max="200" required value="<?= e((string) $ultimoFolio) ?>">
            </label>
        </div>
        <button class="btn btn-primary mt-3" type="submit">Guardar</button>
    </form>
</section>

<?php

declare(strict_types=1);

namespace FinesApp\Controllers;

use FinesApp\Core\Request;
use FinesApp\Core\Response;
use FinesApp\Core\Session;
use FinesApp\Repositories\LibroFolioRepository;
use FinesApp\Support\LibroFolioNumeracion;
use PDOException;

final class HerramientasController extends Controller
{
    public function index(Request $request, array $vars = []): void
    {
        $this->requireLogin();

        $this->view->render('herramientas/index', [
            'title' => 'Herramientas',
        ]);
    }

    public function libroFolio(Request $request, array $vars = []): void
    {
        $this->requireEdit();
        $error = flash('error');
        $actual = null;
        try {
            $actual = (new LibroFolioRepository($this->pdo))->actual();
        } catch (PDOException) {
            $error = $error ?? 'Falta la tabla de libro y folio. Hay que correr la migración antes de guardar.';
        }

        $this->view->render('herramientas/libro-folio', [
            'title' => 'Libro y folio',
            'ultimoLibro' => $actual['ultimo_libro'] ?? '',
            'ultimoFolio' => $actual['ultimo_folio'] ?? '',
            'notice' => flash('notice'),
            'error' => $error,
        ]);
    }

    public function saveLibroFolio(Request $request, array $vars = []): void
    {
        $this->requireEdit();
        $this->csrf->validate($request->input('_token'));

        $libro = LibroFolioNumeracion::entero($request->input('ultimo_libro'));
        $folio = LibroFolioNumeracion::entero($request->input('ultimo_folio'));
        if ($libro === null || $folio === null || !LibroFolioNumeracion::valido($libro, $folio)) {
            Session::flash('error', 'El folio debe estar entre 1 y 200, y el libro debe ser un entero mayor o igual que 1.');
            Response::redirect(url('/herramientas/libro-folio'));
        }

        try {
            (new LibroFolioRepository($this->pdo))->guardar($libro, $folio);
        } catch (PDOException) {
            Session::flash('error', 'No se pudo guardar el último libro y folio.');
            Response::redirect(url('/herramientas/libro-folio'));
        }

        Session::flash('notice', 'Último libro y folio guardados.');
        Response::redirect(url('/herramientas/libro-folio'));
    }
}

<?php

use App\Http\Controllers\EquipmentController;
use App\Http\Controllers\LaborController;
use App\Http\Controllers\MaterialController;
use App\Http\Controllers\PriceAdjustmentController;
use App\Http\Controllers\ProductionController;
use App\Models\Equipment;
use App\Models\Labor;
use App\Models\Material;
use App\Models\PriceAdjustmentRequest;
use App\Models\Production;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', function () {
        return Inertia::render('dashboard', [
            'stats' => [
                'materials' => Material::count(),
                'labor' => Labor::count(),
                'equipment' => Equipment::count(),
                'productions' => Production::count(),
                'pendingRequests' => PriceAdjustmentRequest::where('status', 'pending')->count(),
                'totalMaterialsValue' => (float) Material::sum('current_price'),
            ],
        ]);
    })->name('dashboard');

    Route::resource('materials', MaterialController::class)->except(['create', 'edit']);

    Route::resource('equipment', EquipmentController::class)->except(['create', 'edit']);

    Route::resource('labor', LaborController::class)->except(['create', 'edit']);

    Route::resource('productions', ProductionController::class)->except(['create', 'edit']);

    Route::post('productions/{production}/approve', [ProductionController::class, 'approve'])
        ->name('productions.approve');

    Route::resource('price-requests', PriceAdjustmentController::class)->except(['edit', 'update']);
});

require __DIR__.'/settings.php';

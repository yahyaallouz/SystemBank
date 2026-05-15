<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('compte_bancaire_id')->constrained('compte_bancaires')->onDelete('cascade');
            $table->unsignedBigInteger('dest_compte_id')->nullable(); // For transfers
            $table->enum('type', ['depot', 'retrait', 'virement']);
            $table->decimal('montant', 15, 2);
            $table->string('description')->nullable();
            $table->timestamps();

            $table->foreign('dest_compte_id')->references('id')->on('compte_bancaires')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('transactions');
    }
};

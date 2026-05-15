<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Transaction extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'compte_bancaire_id',
        'dest_compte_id',
        'type',
        'montant',
        'description',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function compte()
    {
        return $this->belongsTo(CompteBancaire::class, 'compte_bancaire_id');
    }

    public function destinationCompte()
    {
        return $this->belongsTo(CompteBancaire::class, 'dest_compte_id');
    }
}

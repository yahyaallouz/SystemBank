<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CompteBancaire extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'titulaire',
        'numero_compte',
        'solde',
        'type_compte',
        'date_creation'
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}

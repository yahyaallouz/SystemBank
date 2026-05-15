<?php

namespace App\Http\Controllers;

use App\Models\CompteBancaire;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class CompteBancaireController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    public function index()
    {
        $user = auth('api')->user();
        if ($user->is_admin) {
            $comptes = CompteBancaire::all();
        } else {
            $comptes = $user->comptes;
        }
        return response()->json($comptes);
    }

    // Find a compte by its numero_compte (for transfers to other users)
    public function findByNumero($numero)
    {
        $compte = CompteBancaire::where('numero_compte', $numero)->first();
        if (!$compte) {
            return response()->json(['message' => 'Compte introuvable.'], 404);
        }
        // Return safe info only (no sensitive data)
        return response()->json([
            'id' => $compte->id,
            'titulaire' => $compte->titulaire,
            'numero_compte' => $compte->numero_compte,
            'type_compte' => $compte->type_compte,
        ]);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'titulaire' => 'required|string|max:255',
            'numero_compte' => 'required|string|unique:compte_bancaires',
            'solde' => 'required|numeric',
            'type_compte' => 'required|in:courant,épargne',
            'date_creation' => 'required|date',
            'user_id' => 'sometimes|exists:users,id' // Admins can specify user_id
        ]);

        if ($validator->fails()) {
            return response()->json($validator->errors(), 400);
        }

        $user = auth('api')->user();
        
        // If admin and user_id is provided, use that. Otherwise use current user.
        $targetUserId = ($user->is_admin && $request->has('user_id')) ? $request->user_id : $user->id;

        $compte = CompteBancaire::create(array_merge(
            $request->all(),
            ['user_id' => $targetUserId]
        ));

        return response()->json([
            'message' => 'Compte bancaire créé avec succès',
            'compte' => $compte
        ], 201);
    }

    public function show($id)
    {
        $user = auth('api')->user();
        if ($user->is_admin) {
            $compte = CompteBancaire::find($id);
        } else {
            $compte = $user->comptes()->find($id);
        }

        if (!$compte) {
            return response()->json(['message' => 'Compte non trouvé'], 404);
        }

        return response()->json($compte);
    }

    public function update(Request $request, $id)
    {
        $user = auth('api')->user();
        if ($user->is_admin) {
            $compte = CompteBancaire::find($id);
        } else {
            $compte = $user->comptes()->find($id);
        }

        if (!$compte) {
            return response()->json(['message' => 'Compte non trouvé'], 404);
        }

        $validator = Validator::make($request->all(), [
            'titulaire' => 'sometimes|string|max:255',
            'numero_compte' => 'sometimes|string|unique:compte_bancaires,numero_compte,' . $id,
            'solde' => 'sometimes|numeric',
            'type_compte' => 'sometimes|in:courant,épargne',
            'date_creation' => 'sometimes|date',
        ]);

        if ($validator->fails()) {
            return response()->json($validator->errors(), 400);
        }

        $compte->update($request->all());

        return response()->json([
            'message' => 'Compte bancaire mis à jour avec succès',
            'compte' => $compte
        ]);
    }

    public function destroy($id)
    {
        $user = auth('api')->user();
        if ($user->is_admin) {
            $compte = CompteBancaire::find($id);
        } else {
            $compte = $user->comptes()->find($id);
        }

        if (!$compte) {
            return response()->json(['message' => 'Compte non trouvé'], 404);
        }

        $compte->delete();

        return response()->json(['message' => 'Compte bancaire supprimé avec succès']);
    }
}

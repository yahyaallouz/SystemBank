<?php

namespace App\Http\Controllers;

use App\Models\CompteBancaire;
use App\Models\Transaction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class TransactionController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    public function index()
    {
        $user = auth('api')->user();
        if ($user->is_admin) {
            $transactions = Transaction::with(['user', 'compte', 'destinationCompte'])->latest()->get();
        } else {
            // Get all account IDs belonging to this user
            $userCompteIds = $user->comptes()->pluck('id')->toArray();

            $transactions = Transaction::with(['compte', 'destinationCompte'])
                ->where(function ($q) use ($user, $userCompteIds) {
                    // Transactions initiated by this user
                    $q->where('user_id', $user->id)
                      // OR transactions where user's account is the destination
                      ->orWhereIn('dest_compte_id', $userCompteIds);
                })
                ->latest()
                ->get();
        }
        return response()->json($transactions);
    }

    public function deposit(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'compte_id' => 'required|exists:compte_bancaires,id',
            'montant' => 'required|numeric|min:0.01',
            'description' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json($validator->errors(), 400);
        }

        return DB::transaction(function () use ($request) {
            $compte = CompteBancaire::findOrFail($request->compte_id);
            $compte->solde += $request->montant;
            $compte->save();

            $transaction = Transaction::create([
                'user_id' => auth('api')->id(),
                'compte_bancaire_id' => $compte->id,
                'type' => 'depot',
                'montant' => $request->montant,
                'description' => $request->description ?? 'Dépôt de fonds',
            ]);

            return response()->json(['message' => 'Dépôt effectué avec succès', 'transaction' => $transaction]);
        });
    }

    public function withdraw(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'compte_id' => 'required|exists:compte_bancaires,id',
            'montant' => 'required|numeric|min:0.01',
            'description' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json($validator->errors(), 400);
        }

        return DB::transaction(function () use ($request) {
            $compte = CompteBancaire::findOrFail($request->compte_id);

            if ($compte->solde < $request->montant) {
                return response()->json(['message' => 'Solde insuffisant'], 400);
            }

            $compte->solde -= $request->montant;
            $compte->save();

            $transaction = Transaction::create([
                'user_id' => auth('api')->id(),
                'compte_bancaire_id' => $compte->id,
                'type' => 'retrait',
                'montant' => $request->montant,
                'description' => $request->description ?? 'Retrait de fonds',
            ]);

            return response()->json(['message' => 'Retrait effectué avec succès', 'transaction' => $transaction]);
        });
    }

    public function transfer(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'from_compte_id' => 'required|exists:compte_bancaires,id',
            'to_compte_id' => 'required|exists:compte_bancaires,id|different:from_compte_id',
            'montant' => 'required|numeric|min:0.01',
            'description' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json($validator->errors(), 400);
        }

        return DB::transaction(function () use ($request) {
            $fromCompte = CompteBancaire::findOrFail($request->from_compte_id);
            $toCompte = CompteBancaire::findOrFail($request->to_compte_id);

            if ($fromCompte->solde < $request->montant) {
                return response()->json(['message' => 'Solde insuffisant pour le virement'], 400);
            }

            $fromCompte->solde -= $request->montant;
            $fromCompte->save();

            $toCompte->solde += $request->montant;
            $toCompte->save();

            $transaction = Transaction::create([
                'user_id' => auth('api')->id(),
                'compte_bancaire_id' => $fromCompte->id,
                'dest_compte_id' => $toCompte->id,
                'type' => 'virement',
                'montant' => $request->montant,
                'description' => $request->description ?? 'Virement bancaire',
            ]);

            return response()->json(['message' => 'Virement effectué avec succès', 'transaction' => $transaction]);
        });
    }
}

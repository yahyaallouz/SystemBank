<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    // List all registered users (admin only)
    public function index()
    {
        $admin = auth('api')->user();
        if (!$admin->is_admin) {
            return response()->json(['message' => 'Accès refusé.'], 403);
        }

        $users = User::select('id', 'name', 'email', 'is_admin', 'created_at')
            ->withCount('comptes')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($users);
    }

    // Delete a user (admin only)
    public function destroy($id)
    {
        $admin = auth('api')->user();
        if (!$admin->is_admin) {
            return response()->json(['message' => 'Accès refusé.'], 403);
        }
        if ($admin->id == $id) {
            return response()->json(['message' => 'Vous ne pouvez pas supprimer votre propre compte.'], 400);
        }

        $user = User::findOrFail($id);
        $user->delete();

        return response()->json(['message' => 'Utilisateur supprimé avec succès.']);
    }

    // Toggle admin role (admin only)
    public function toggleAdmin($id)
    {
        $admin = auth('api')->user();
        if (!$admin->is_admin) {
            return response()->json(['message' => 'Accès refusé.'], 403);
        }

        $user = User::findOrFail($id);
        $user->is_admin = !$user->is_admin;
        $user->save();

        return response()->json(['message' => 'Rôle mis à jour.', 'user' => $user]);
    }
}

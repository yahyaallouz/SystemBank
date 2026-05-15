<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

class AdminUserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Delete any existing admin to ensure clean password
        DB::table('users')->where('email', 'admin@systembank.com')->delete();

        // Create fresh admin with properly hashed password
        DB::table('users')->insert([
            'name' => 'System Admin',
            'email' => 'admin@systembank.com',
            'password' => Hash::make('password123'),
            'is_admin' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->command->info('Admin user created: admin@systembank.com / password123');
    }
}

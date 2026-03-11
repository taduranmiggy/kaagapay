<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Create demo user for testing
        User::create([
            'name' => 'Demo User',
            'email' => 'demo@kaagapay.com',
            'phone_number' => '09100000099',
            'password' => Hash::make('Demo@12345'),
            'role' => User::ROLE_USER,
            'rhu_assigned' => 'RHU1',
            'is_active' => true,
            'email_verified_at' => now(),
            'accessibility_settings' => User::DEFAULT_ACCESSIBILITY_SETTINGS,
        ]);

        // Create super admin user
        User::create([
            'name' => 'Super Admin',
            'email' => 'superadmin@kaagapay.com',
            'phone_number' => '09100000000',
            'password' => Hash::make('SuperAdmin@123'),
            'role' => User::ROLE_SUPER_ADMIN,
            'rhu_assigned' => null,
            'is_active' => true,
            'email_verified_at' => now(),
            'accessibility_settings' => User::DEFAULT_ACCESSIBILITY_SETTINGS,
        ]);

        // Create admin user
        User::create([
            'name' => 'Admin User',
            'email' => 'admin@kaagapay.com',
            'phone_number' => '09100000001',
            'password' => Hash::make('Admin@12345'),
            'role' => User::ROLE_ADMIN,
            'rhu_assigned' => 'RHU1',
            'is_active' => true,
            'email_verified_at' => now(),
            'accessibility_settings' => User::DEFAULT_ACCESSIBILITY_SETTINGS,
        ]);

        // Create staff users for each RHU
        User::create([
            'name' => 'Staff RHU1',
            'email' => 'staff1@kaagapay.com',
            'phone_number' => '09100000002',
            'password' => Hash::make('Staff@12345'),
            'role' => User::ROLE_STAFF,
            'rhu_assigned' => 'RHU1',
            'is_active' => true,
            'email_verified_at' => now(),
            'accessibility_settings' => User::DEFAULT_ACCESSIBILITY_SETTINGS,
        ]);

        User::create([
            'name' => 'Staff RHU2',
            'email' => 'staff2@kaagapay.com',
            'phone_number' => '09100000003',
            'password' => Hash::make('Staff@12345'),
            'role' => User::ROLE_STAFF,
            'rhu_assigned' => 'RHU2',
            'is_active' => true,
            'email_verified_at' => now(),
            'accessibility_settings' => User::DEFAULT_ACCESSIBILITY_SETTINGS,
        ]);

        // Create regular users
        for ($i = 1; $i <= 5; $i++) {
            User::create([
                'name' => "User $i",
                'email' => "user$i@kaagapay.com",
                'phone_number' => "0910000000" . ($i + 3),
                'password' => Hash::make('User@12345'),
                'role' => User::ROLE_USER,
                'rhu_assigned' => $i % 2 === 0 ? 'RHU1' : 'RHU2',
                'is_active' => true,
                'email_verified_at' => now(),
                'accessibility_settings' => User::DEFAULT_ACCESSIBILITY_SETTINGS,
            ]);
        }
    }
}

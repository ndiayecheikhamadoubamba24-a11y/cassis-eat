<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<User> */
class UserFactory extends Factory
{
    public function definition(): array
    {
        return [
            'nom' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'password' => 'password',
        ];
    }

    public function role(string $role, ?int $prisonId = null): static
    {
        return $this->state(fn () => ['role' => $role, 'prison_id' => $prisonId]);
    }
}

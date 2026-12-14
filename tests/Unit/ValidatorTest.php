<?php

declare(strict_types=1);

use App\Core\Validator;
use PHPUnit\Framework\TestCase;

final class ValidatorTest extends TestCase
{
    private function validPokemon(): array
    {
        return [
            'slot_number' => 1,
            'pokemon_api_id' => 25,

            'hp_ev' => 0,
            'attack_ev' => 252,
            'defense_ev' => 0,
            'special_attack_ev' => 0,
            'special_defense_ev' => 4,
            'speed_ev' => 252,

            'hp_iv' => 31,
            'attack_iv' => 31,
            'defense_iv' => 31,
            'special_attack_iv' => 31,
            'special_defense_iv' => 31,
            'speed_iv' => 31,

            'move_1' => 'thunderbolt',
            'move_2' => '',
            'move_3' => '',
            'move_4' => '',
        ];
    }

    public function testValidPokemonPassesValidation(): void
    {
        $errors = Validator::pokemonTeam([
            $this->validPokemon(),
        ]);

        $this->assertSame([], $errors);
    }

    public function testAlternateFormIdPassesValidation(): void
    {
        $pokemon = $this->validPokemon();

        // Forms live above PokéAPI's 1–1025 national dex range
        // (10236 is Hisuian Samurott).
        $pokemon['pokemon_api_id'] = 10236;

        $errors = Validator::pokemonTeam([$pokemon]);

        $this->assertSame([], $errors);
    }

    public function testEvCannotExceed252(): void
    {
        $pokemon = $this->validPokemon();

        $pokemon['attack_ev'] = 253;

        $errors = Validator::pokemonTeam([$pokemon]);

        $this->assertArrayHasKey(
            'pokemon.0.attack_ev',
            $errors
        );
    }

    public function testIvCannotExceed31(): void
    {
        $pokemon = $this->validPokemon();

        $pokemon['hp_iv'] = 32;

        $errors = Validator::pokemonTeam([$pokemon]);

        $this->assertArrayHasKey(
            'pokemon.0.hp_iv',
            $errors
        );
    }

    public function testTotalEvsCannotExceed510(): void
    {
        $pokemon = $this->validPokemon();

        $pokemon['hp_ev'] = 252;
        $pokemon['attack_ev'] = 252;
        $pokemon['speed_ev'] = 252;

        $errors = Validator::pokemonTeam([$pokemon]);

        $this->assertArrayHasKey(
            'pokemon.0.evs',
            $errors
        );
    }

    public function testDuplicateSlotsAreRejected(): void
    {
        $first = $this->validPokemon();
        $second = $this->validPokemon();

        $second['slot_number'] = 1;
        $second['pokemon_api_id'] = 6;

        $errors = Validator::pokemonTeam([
            $first,
            $second,
        ]);

        $this->assertArrayHasKey(
            'pokemon.1.slot_number',
            $errors
        );
    }

    public function testAFullSetFromTheBuilderPasses(): void
    {
        $pokemon = $this->validPokemon() + [
            'pokemon_name' => 'samurott-hisui',
            'nickname' => 'Sharpie ✨',
            'ability' => 'sharpness',
            'item' => 'heavy-duty-boots',
            'nature' => 'jolly',
        ];
        $pokemon['move_2'] = 'u-turn';
        $pokemon['move_3'] = 'hidden-power-fire';
        $pokemon['move_4'] = null;

        $this->assertSame([], Validator::pokemonTeam([$pokemon]));
    }

    public function testEmptyTextFieldsMeanNotChosenYet(): void
    {
        $pokemon = $this->validPokemon() + [
            'nickname' => null,
            'ability' => '',
            'item' => null,
            'nature' => '',
        ];

        $this->assertSame([], Validator::pokemonTeam([$pokemon]));
    }

    /**
     * @return array<string, array{string, mixed, string}>
     */
    public static function invalidTextFields(): array
    {
        return [
            'ability with spaces and capitals' => ['ability', 'Solar Power', 'Invalid ability name.'],
            'item with markup' => ['item', '<script>alert(1)</script>', 'Invalid item name.'],
            'move with a trailing hyphen' => ['move_2', 'u-turn-', 'Invalid move name.'],
            'move longer than the column' => ['move_1', str_repeat('a', 101), 'Invalid move name.'],
            'Pokémon name that is a number' => ['pokemon_name', 25, 'Invalid Pokémon name.'],
            'item sent as a list' => ['item', ['leftovers'], 'Invalid item name.'],
            'made-up nature' => ['nature', 'sleepy', 'Unknown nature.'],
            'nature in capitals' => ['nature', 'Jolly', 'Unknown nature.'],
            'nickname too long' => ['nickname', str_repeat('é', 101), 'A nickname cannot be longer than 100 characters.'],
            'nickname with a line break' => ['nickname', "Line\nbreak", 'Invalid nickname.'],
            'nickname that is not text' => ['nickname', ['a'], 'Invalid nickname.'],
            'nickname that is not UTF-8' => ['nickname', "\xC3\x28", 'Invalid nickname.'],
        ];
    }

    #[\PHPUnit\Framework\Attributes\DataProvider('invalidTextFields')]
    public function testInvalidTextFieldsAreRejected(string $field, mixed $value, string $message): void
    {
        $pokemon = $this->validPokemon();
        $pokemon[$field] = $value;

        $this->assertSame(
            ["pokemon.0.$field" => $message],
            Validator::pokemonTeam([$pokemon])
        );
    }

    public function testTheLongestAllowedValuesPass(): void
    {
        $pokemon = $this->validPokemon();
        $pokemon['move_1'] = str_repeat('a', 100);
        $pokemon['nickname'] = str_repeat('é', 100);

        $this->assertSame([], Validator::pokemonTeam([$pokemon]));
    }
}

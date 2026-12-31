<?php

const RECIPE_ID = '01kdjq5v0000000000000000r1';

it('answers 401 in JSON without a session', function (string $method, string $uri) {
    // Without an Accept header, like a plain browser visit.
    $this->call($method, "/api{$uri}")->assertUnauthorized()->assertJsonStructure(['message']);
})->with([
    ['POST', '/auth/logout'],
    ['GET', '/me'],
    ['PATCH', '/me'],
    ['GET', '/recipes'],
    ['POST', '/recipes'],
    ['GET', '/recipes/'.RECIPE_ID],
    ['PUT', '/recipes/'.RECIPE_ID],
    ['DELETE', '/recipes/'.RECIPE_ID],
    ['POST', '/recipes/'.RECIPE_ID.'/duplicate'],
    ['PUT', '/recipes/'.RECIPE_ID.'/favorite'],
    ['POST', '/recipes/'.RECIPE_ID.'/share'],
    ['DELETE', '/recipes/'.RECIPE_ID.'/share'],
    ['POST', '/recipes/'.RECIPE_ID.'/images'],
    ['DELETE', '/images/01kdjq5v0000000000000000m1'],
    ['GET', '/tags'],
    ['PUT', '/me/password'],
    ['GET', '/admin/users'],
    ['POST', '/admin/users/01kdjq5v0000000000000000a1/password'],
    ['DELETE', '/admin/users/01kdjq5v0000000000000000a1'],
]);

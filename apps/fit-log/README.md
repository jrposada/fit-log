# FIT Log

App to track workouts and climbing sessions.

## Create a new user

API call to `{{baseUrl}}/api/users` with payload:

```
{
    "email": "{{email}}",
    "password": "{{password}}"
}
```

## Contribute

Branch from `beta` and open pull requests against `beta`, not `main`. Merging `beta` into `main` releases to production.

Check [developer guide](../../CONTRIBUTING.md)

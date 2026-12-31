# <YOUR_APP_NAME>

Built with [Wasp](https://wasp.sh), based on the [Open Saas](https://opensaas.sh) template.

## Development

### Running locally

- Install the dependencies with `__waspInstallCommand__`.
- Make sure you have the `.env.client` and `.env.server` files with correct dev values in the root of the project.
- Run `__waspDevCommand__` and leave it running. It starts the database for you.
- [OPTIONAL]: If this is the first time starting the app, or you've just made changes to your entities/prisma schema, also run `__waspCommand__ db migrate-dev`.

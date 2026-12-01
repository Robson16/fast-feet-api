import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const config = new DocumentBuilder()
    .setTitle("Fast Feet API")
    .setDescription(
      `
Fast Feet is a REST API for managing packet deliveries, users, delivery addresses, and recipient notifications.

### Main capabilities
- Authenticate users and manage user profiles and roles.
- Create and manage delivery addresses linked to recipients.
- Create, search, and track packets through their delivery statuses.
- Find nearby packets and filter lists by status, location, recipient, or deliverer.
- Provide delivery proof photos and retrieve temporary photo URLs.
- List and mark recipient notifications as read.

### Authentication and access
Authenticate with \`POST /auth\` to receive a JWT access token. Send it as a bearer token to protected endpoints. Access is controlled by the user's role (\`ADMIN\`, \`DELIVERER\`, or \`RECIPIENT\`) and, where applicable, their relationship to the packet.

### Delivery proof
Marking a packet as delivered requires a JPEG, PNG, or WebP photo. The authenticated deliverer must be the one assigned to the packet.

List endpoints support pagination and the filters documented for each operation. See the endpoint schemas below for accepted inputs and response formats.
`,
    )
    .setVersion("1.0")
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup("api", app, document);

  await app.listen(3333);
}

bootstrap();

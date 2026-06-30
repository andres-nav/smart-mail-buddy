import * as cdk from "aws-cdk-lib";
import { Construct } from "constructs";
import { EmailProcessor } from "../constructs/email-processor";

export class ServiceStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    new EmailProcessor(this, "EmailProcessor", {
stackName: this.stackName,
      organizationName: "EmailAttachmentProcessor",
      userName: "processor",
      userEmail: "processor@example.com",
      // Sourced from env so no secret is committed; if unset, the user is not created.
      // Use AWS Secrets Manager in production.
      userPassword: process.env.WORKMAIL_USER_PASSWORD,
    });
  }
}

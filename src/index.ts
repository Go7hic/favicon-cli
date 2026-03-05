#!/usr/bin/env node
import { Command } from "commander"
import { fetchCommand } from "./commands/fetch.js"
import { convertCommand } from "./commands/convert.js"

const program = new Command()

program
  .name("favicon-so")
  .description("CLI for favicon.so — fetch favicons & convert images to favicon packages")
  .version("0.1.0")

program.addCommand(fetchCommand)
program.addCommand(convertCommand)

program.parse()

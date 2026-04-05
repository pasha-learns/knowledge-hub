import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserBodyDto } from './dto/update-user-body.dto';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { JwtPayload } from '../common/entities';
import {
  applyPagination,
  applySort,
} from '../common/utils/list-helpers';

@ApiTags('Users')
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @ApiOperation({ summary: 'List users' })
  findAll(@Query() query: ListQueryDto) {
    let users = this.userService.findAll();
    users = applySort(users, query.sortBy, query.order, [
      'id',
      'login',
      'role',
      'createdAt',
      'updatedAt',
    ]);
    return applyPagination(users, query.page, query.limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user by id' })
  findOne(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.userService.findById(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create user' })
  create(
    @Body() dto: CreateUserDto,
    @Req() req: Request & { user?: JwtPayload },
  ) {
    return this.userService.create(dto, req.user);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update user (password or role)' })
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateUserBodyDto,
    @Req() req: Request & { user?: JwtPayload },
  ) {
    return this.userService.update(id, dto, req.user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete user' })
  remove(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Req() req: Request & { user?: JwtPayload },
  ) {
    this.userService.delete(id, req.user);
  }
}
